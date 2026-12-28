package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/lib/pq"
)

type BlogDTO struct {
	Title  string   `json:"blogTitle"`
	Body   string   `json:"blogBody"`
	Tags   []string `json:"blogTags"`
	Series string   `json:"blogSeries"`
}

func BlogHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	switch r.Method {
	case http.MethodGet:
		// Handle GET request
		getBlogs(w, r)
	case http.MethodPost:
		// Handle POST request
		var blogDTO BlogDTO
		if err := json.NewDecoder(r.Body).Decode(&blogDTO); err != nil {
			http.Error(w, "Failed to decode blog data: "+err.Error(), http.StatusBadRequest)
			return
		}
		saveBlog(blogDTO, w, r)
	case http.MethodPut:
		// Handle PUT request
		var blogDTO BlogDTO
		if err := json.NewDecoder(r.Body).Decode(&blogDTO); err != nil {
			http.Error(w, "Failed to decode blog data: "+err.Error(), http.StatusBadRequest)
			return
		}
		saveBlog(blogDTO, w, r)
	}
}

// blogByIDHandler handles requests to /blog/{id}, e.g. PUT /blog/3 to update
// an existing blog in place, or DELETE /blog/3 to remove it.
func blogByIDHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	id, err := strconv.ParseInt(strings.TrimPrefix(r.URL.Path, "/blog/"), 10, 64)
	if err != nil || id <= 0 {
		http.Error(w, "Invalid blog id", http.StatusBadRequest)
		return
	}
	if r.Method == http.MethodDelete {
		deleteBlog(id, w)
		return
	}
	var blogDTO BlogDTO
	if err := json.NewDecoder(r.Body).Decode(&blogDTO); err != nil {
		http.Error(w, "Failed to decode blog data: "+err.Error(), http.StatusBadRequest)
		return
	}
	updateBlog(blogDTO, id, w)
}

func getBlogs(w http.ResponseWriter, r *http.Request) {
	rows, err := db.Query("SELECT id, title, body, created_at, tags, series FROM data ORDER BY id")
	if err != nil {
		http.Error(w, "Failed to query data: "+err.Error(), http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	// Ensure we always return an array, not null
	blogs := []map[string]interface{}{}
	for rows.Next() {
		var id int64
		var title, body, series string
		var createdAt time.Time
		var tags []string
		if err := rows.Scan(&id, &title, &body, &createdAt, pq.Array(&tags), &series); err != nil {
			http.Error(w, "Failed to scan blog: "+err.Error(), http.StatusInternalServerError)
			return
		}
		blogs = append(blogs, map[string]interface{}{
			"id":         id,
			"title":      title,
			"body":       body,
			"created_at": createdAt,
			"tags":       tags,
			"series":     series,
		})
	}
	json.NewEncoder(w).Encode(blogs)
}

func queryRows(query string, args ...interface{}) ([]map[string]interface{}, error) {
	rows, err := db.Query(query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	columns, err := rows.Columns()
	if err != nil {
		return nil, err
	}

	var results []map[string]interface{}
	for rows.Next() {
		values := make([]interface{}, len(columns))
		valuePtrs := make([]interface{}, len(columns))
		for i := range columns {
			valuePtrs[i] = &values[i]
		}

		if err := rows.Scan(valuePtrs...); err != nil {
			return nil, err
		}

		rowMap := make(map[string]interface{})
		for i, col := range columns {
			rowMap[col] = values[i]
		}
		results = append(results, rowMap)
	}
	return results, nil
}

func saveBlog(dto BlogDTO, w http.ResponseWriter, r *http.Request) error {
	if dto.Title == "" || dto.Body == "" {
		http.Error(w, "Title and Body are required", http.StatusBadRequest)
		return fmt.Errorf("missing title or body")
	}
	payload := map[string]interface{}{
		"title":  dto.Title,
		"body":   dto.Body,
		"tags":   pq.Array(cleanTags(dto.Tags)),
		"series": dto.Series,
	}
	if err := insertRow(payload); err != nil {
		http.Error(w, "Failed to save blog: "+err.Error(), http.StatusInternalServerError)
		return err
	}
	w.WriteHeader(http.StatusCreated)
	return nil
}

func updateBlog(dto BlogDTO, id int64, w http.ResponseWriter) error {
	if dto.Title == "" || dto.Body == "" {
		http.Error(w, "Title and Body are required", http.StatusBadRequest)
		return fmt.Errorf("missing title or body")
	}
	res, err := db.Exec(
		"UPDATE data SET title = $1, body = $2, tags = $3, series = $4 WHERE id = $5",
		dto.Title, dto.Body, pq.Array(cleanTags(dto.Tags)), dto.Series, id)
	if err != nil {
		http.Error(w, "Failed to update blog: "+err.Error(), http.StatusInternalServerError)
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		http.Error(w, "Failed to update blog: "+err.Error(), http.StatusInternalServerError)
		return err
	}
	if affected == 0 {
		http.Error(w, "Blog not found", http.StatusNotFound)
		return fmt.Errorf("blog %d not found", id)
	}
	w.WriteHeader(http.StatusOK)
	return nil
}

// deleteBlog removes the blog with the given id. Returns 404 when no row
// matches, mirroring updateBlog.
func deleteBlog(id int64, w http.ResponseWriter) error {
	res, err := db.Exec("DELETE FROM data WHERE id = $1", id)
	if err != nil {
		http.Error(w, "Failed to delete blog: "+err.Error(), http.StatusInternalServerError)
		return err
	}
	affected, err := res.RowsAffected()
	if err != nil {
		http.Error(w, "Failed to delete blog: "+err.Error(), http.StatusInternalServerError)
		return err
	}
	if affected == 0 {
		http.Error(w, "Blog not found", http.StatusNotFound)
		return fmt.Errorf("blog %d not found", id)
	}
	w.WriteHeader(http.StatusOK)
	return nil
}

// cleanTags trims whitespace around tags, drops empty ones, and dedupes
// (preserving order).
func cleanTags(tags []string) []string {
	cleaned := make([]string, 0, len(tags))
	seen := make(map[string]struct{}, len(tags))
	for _, tag := range tags {
		tag = strings.TrimSpace(tag)
		if tag == "" {
			continue
		}
		if _, dup := seen[tag]; dup {
			continue
		}
		seen[tag] = struct{}{}
		cleaned = append(cleaned, tag)
	}
	return cleaned
}

var validIdentifier = regexp.MustCompile(`^[a-zA-Z_][a-zA-Z0-9_]*$`)

func insertRow(data map[string]interface{}) error {
	cols := make([]string, 0, len(data))
	vals := make([]interface{}, 0, len(data))
	placeholders := make([]string, 0, len(data))
	i := 1
	for col, val := range data {
		if !validIdentifier.MatchString(col) {
			return fmt.Errorf("invalid column name: %s", col)
		}
		cols = append(cols, col)
		vals = append(vals, val)
		placeholders = append(placeholders, fmt.Sprintf("$%d", i))
		i++
	}

	query := fmt.Sprintf(
		"INSERT INTO data (%s) VALUES (%s)",
		strings.Join(cols, ", "),
		strings.Join(placeholders, ", "))
	_, err := db.Exec(query, vals...)
	return err
}
