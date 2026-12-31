# Database

| File | Contents |
|---|---|
| `config.jsonc` | Sign-in and API settings |
| `migrations/` | All tables, access rules and functions, in order |
| `seed.sql` | A test product for local use only |

| Migration | Adds |
|---|---|
| `initial_schema` | Tables and their limits |
| `seed_reference_data` | Categories and placeholder business details |
| `access_rules` | Closes everything; the admin check; the photo bucket |
| `public_catalog` | `get_status` and `get_catalog`, for the app |
| `import_functions` | Preview and apply a CSV import |
| `admin_functions` | Product list, quick edit, business details, history |

Never edit an applied migration; add a new one. Tests are in [`db-tests/`](../db-tests), and the commands are in [OPERATIONS.md](../docs/OPERATIONS.md).
