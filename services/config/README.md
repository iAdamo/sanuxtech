# services/config

`serverEnv()` validates server environment variables with zod and returns them typed. It imports
`server-only`, so pulling it into a client component fails the build (NFR-09). Empty values count as
unset. Every variable is optional; `.env.example` says what each one switches on.
