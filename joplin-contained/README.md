### Resetting Admin password
Forgot password on login page.
This will add an entry to the emails table in the database.

```
podman exec -it joplin-db psql -U <user used by joplin>
```

List databases
```
\l
```

List tables
```
\dt
```

List emails with link to reset admin password
```
SELECT * FROM emails;
```

d