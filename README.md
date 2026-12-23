# XVira — Steel Connection Design

**A structural engineering application for the analysis and design of steel connections.**

XVira brings steel connection design workflows into one application, combining engineering calculation engines with project-oriented tools and a modern web interface.

> **Project status:** Active development. Verify applicable design standards, assumptions, input data, and calculation results before using them in engineering work.

## Core Capabilities

XVira includes calculation workflows for several steel connection families:

- **Shear connections**
- **Moment connections**
- **Column base plates**
- **Brace gusset plates**
- **Member splices**

The calculation engine registry connects supported connection types to their calculation handlers, design codes, and evaluated limit states.

Additional application capabilities include:

- Project and engineering data management
- Structural load input workflows, including ETABS-related workflows
- DXF and engineering-document output workflows
- User authentication and application features
- Optional AI-assisted functionality

Feature availability may depend on configuration and required third-party service credentials.

## Technology Stack

- React 19
- TypeScript
- Vite
- Express
- Neon PostgreSQL
- Drizzle ORM
- Cloudflare Workers and Wrangler
- Tailwind CSS

## Getting Started

### Prerequisites

- Node.js
- npm
- A PostgreSQL database for database-backed features

### Installation

```bash
git clone https://github.com/govira2025/Xvira.git
cd Xvira
npm install
```

### Environment Configuration

Create a local `.env` file based on `.env.example`. Configure only the services required for the features you intend to use.

Common environment variables include:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk client authentication |
| `CLERK_SECRET_KEY` | Clerk server authentication |
| `GEMINI_API_KEY` | Optional Gemini API integration |
| `APP_URL` | Application base URL |

Never commit `.env` files, credentials, API keys, or production connection strings.

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

### Run the Built Server

```bash
npm start
```

## Testing

The repository provides the following test and validation commands:

```bash
npm test
npm run test:unit
npm run test:property
npm run test:benchmark
npm run lint
```

Integration and Worker smoke tests may require a dedicated, isolated test environment:

```bash
npm run test:integration
npm run smoke:worker
```

**Never run integration or smoke tests against a production database.** Use a separate test database and test credentials.

## Engineering Responsibility

XVira is an engineering software project. It does not replace professional engineering judgment or independent verification.

Before relying on calculation results, users are responsible for checking:

- Input data and boundary conditions
- Applicable building codes and design standards
- Material properties and connection assumptions
- Calculation outputs and detailing requirements
- Suitability of the results for the actual project

All engineering results should be independently reviewed by a qualified professional.

## Project

- **Repository:** [github.com/govira2025/Xvira](https://github.com/govira2025/Xvira)
- **Project author:** Arshak Farmehan
- **Project brand:** Govira

## License

Copyright 2026 Arshak Farmehan.

This project is licensed under the [Apache License, Version 2.0](LICENSE).

You may use, reproduce, modify, and distribute this project in accordance with the terms and conditions of the Apache License, Version 2.0.

A copy of the license is available in the [`LICENSE`](LICENSE) file and online at:

https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, this software is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the LICENSE file for the specific language governing permissions and limitations under the License.
