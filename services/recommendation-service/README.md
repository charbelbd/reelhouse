# recommendation-service

Recommendation micro-service, no database. The main API sends a user's taste profile and the movie catalog; this service scores every movie (`app/Services/Recommender.php`) and returns the best ones with reasons.

MVC: `routes/api.php` → `app/Http/Controllers` → `app/Models` / `app/Services`.

Runs inside Docker, see the README at the root of the project.
