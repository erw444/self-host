package main

import (
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
)

func main() {
	mux := http.NewServeMux()

	// When BACKEND_URL is set, proxy the blog API to the backend so the
	// frontend works standalone: the browser uses relative /blog URLs, which
	// hit this server instead of a hardcoded backend origin.
	if backend := os.Getenv("BACKEND_URL"); backend != "" {
		target, err := url.Parse(backend)
		if err != nil {
			log.Fatalf("invalid BACKEND_URL %q: %v", backend, err)
		}
		proxy := httputil.NewSingleHostReverseProxy(target)
		mux.Handle("/blog", proxy)
		mux.Handle("/blog/", proxy)
		log.Printf("Proxying /blog to %s", backend)
	}

	// Never let browsers or CDNs keep stale copies of the app code: force
	// revalidation on every request so a new deploy shows up on refresh.
	fileServer := http.FileServer(http.Dir("./static"))
	mux.Handle("/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		fileServer.ServeHTTP(w, r)
	}))

	log.Println("Listening on :8081...")
	log.Fatal(http.ListenAndServe(":8081", mux))
}