# WorkSphere
# WorkSphere

WorkSphere is a full-stack application organized as an npm monorepo, with separate frontend and backend applications and shared packages.

## Technology Stack

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4

### Backend
- NestJS 12
- TypeScript
- Express
- Prisma ORM

### Database and Infrastructure
- PostgreSQL 16
- Docker
- Docker Compose

### Development Tools
- npm Workspaces
- Prettier
- ESLint
- Vitest
- Oxlint

## Project Structure

```text
WorkSphere/
├── apps/
│   ├── frontend/          # Next.js frontend application
│   └── backend/           # NestJS backend application
│       ├── src/
│       ├── test/
│       └── prisma/
├── packages/              # Shared packages
├── docs/                  # Project documentation
├── docker-compose.yml     # PostgreSQL Docker configuration
├── prisma.config.ts       # Prisma configuration
├── .env                   # Environment variables
├── .env.example           # Environment variable template
├── .gitignore
├── package.json           # Root workspace configuration
├── package-lock.json
└── README.md
```

## Prerequisites

Make sure the following tools are installed:

- Node.js
- npm
- Docker
- Docker Compose

## Installation

Clone the repository:

```bash
git clone <repository-url>
cd WorkSphere
```

Install project dependencies:

```bash
npm install
```

This installs dependencies for the root project and its configured workspaces.

## Environment Configuration

Create a `.env` file in the project root directory.

Configure the required PostgreSQL environment variables:

```env
POSTGRES_USER=your_username
POSTGRES_PASSWORD=your_password
POSTGRES_DB=worksphere
```

Configure any additional variables required by the Prisma configuration and backend application.

**Important:** Never commit the actual `.env` file or expose database credentials, passwords, or API keys.

If `.env.example` is available, copy it to create your local `.env` file:

```bash
cp .env.example .env
```

Replace the placeholder values with your local configuration.

## Database Setup

WorkSphere uses PostgreSQL 16 through Docker Compose.

Start the database:

```bash
docker compose up -d database
```

Check the running containers:

```bash
docker compose ps
```

View database logs:

```bash
docker compose logs database
```

Stop the database:

```bash
docker compose down
```

The database uses a named Docker volume (`postgres_data`) to persist data between container restarts.

**Note:** Running `docker compose down` does not remove the named volume. Avoid using `docker compose down -v` unless you intentionally want to delete the persisted database data.

## Prisma Setup

The backend uses Prisma ORM to communicate with PostgreSQL.

Run Prisma commands from the backend workspace or specify the workspace explicitly.

Generate the Prisma Client:

```bash
npm exec --workspace=@worksphere/backend -- prisma generate
```

Apply database migrations during development:

```bash
npm exec --workspace=@worksphere/backend -- prisma migrate dev
```

Open Prisma Studio:

```bash
npm exec --workspace=@worksphere/backend -- prisma studio
```

Make sure the database is running and the required environment variables are configured before executing Prisma commands.

## Running the Applications

WorkSphere contains separate frontend and backend applications.

### Start the Backend

```bash
npm run dev:backend
```

This starts the NestJS application in watch mode.

### Start the Frontend

Open another terminal and run:

```bash
npm run dev:frontend
```

This starts the Next.js development server.

## Build Commands

Build the frontend:

```bash
npm run build:frontend
```

Build the backend:

```bash
npm run build:backend
```

## Testing and Code Quality

### Backend Tests

Run backend tests:

```bash
npm run test --workspace=@worksphere/backend
```

Run tests in watch mode:

```bash
npm run test:watch --workspace=@worksphere/backend
```

Run end-to-end tests:

```bash
npm run test:e2e --workspace=@worksphere/backend
```

### Linting

Frontend:

```bash
npm run lint --workspace=@worksphere/frontend
```

Backend:

```bash
npm run lint --workspace=@worksphere/backend
```

### Code Formatting

Format project files:

```bash
npm run format
```

Check formatting:

```bash
npm run format:check
```

## Available Root Scripts

| Command | Description |
|---|---|
| `npm run dev:frontend` | Start frontend development server |
| `npm run dev:backend` | Start backend development server |
| `npm run build:frontend` | Build frontend |
| `npm run build:backend` | Build backend |
| `npm run format` | Format project files |
| `npm run format:check` | Check code formatting |

## Development Workflow

1. Clone the repository.
2. Install dependencies using `npm install`.
3. Configure the environment variables.
4. Start PostgreSQL using Docker Compose.
5. Generate the Prisma Client.
6. Apply the required database migrations.
7. Start the backend development server.
8. Start the frontend development server.
9. Develop and test application features.

## Security Notes

- Keep `.env` files out of version control.
- Never commit passwords, API keys, or database credentials.
- Use `.env.example` to document required environment variables with placeholder values.
- Keep dependencies updated.
- Use appropriate database permissions.

---

**WorkSphere**  
Full-Stack Application Development