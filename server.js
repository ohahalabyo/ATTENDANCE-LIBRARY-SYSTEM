// server.ts
import "dotenv/config";
import express from "express";
import path2 from "path";
import fs2 from "fs";
import crypto2 from "crypto";

// server/seed.ts
var BOOK_CATEGORIES = [
  {
    id: "platform-devops",
    name: "Platform Technologies & DevOps",
    shortLabel: "Platform & DevOps",
    description: "Containerization, Docker orchestration, Linux server administration, Git workflows, and cloud deployment.",
    spineColor: "#0F1B2D",
    accentColor: "#93C5FD"
  },
  {
    id: "cs-algorithms",
    name: "Computer Science & Algorithms",
    shortLabel: "CS & Algorithms",
    description: "Data structures, computational complexity, discrete logic, and core software problem solving.",
    spineColor: "#1E3A8A",
    accentColor: "#DBEAFE"
  },
  {
    id: "database-systems",
    name: "Database & Information Systems",
    shortLabel: "Databases",
    description: "Relational modeling, SQL query optimization, normalization, transaction integrity, and schema design.",
    spineColor: "#14532D",
    accentColor: "#BBF7D0"
  },
  {
    id: "networking-security",
    name: "Networking & Cybersecurity",
    shortLabel: "Networking & Security",
    description: "TCP/IP architecture, SSH tunneling, firewall policy (UFW), routing, and secure infrastructure.",
    spineColor: "#7C2D12",
    accentColor: "#FED7AA"
  },
  {
    id: "web-software",
    name: "Web & Software Engineering",
    shortLabel: "Software Engineering",
    description: "Full-stack architecture, TypeScript application design, API contracts, testing, and maintainability.",
    spineColor: "#312E81",
    accentColor: "#C7D2FE"
  },
  {
    id: "research-gened",
    name: "Academic Research & General Education",
    shortLabel: "Research & Ethics",
    description: "Technical writing, IT ethics, quantitative research methods, and academic documentation standards.",
    spineColor: "#44403C",
    accentColor: "#E7E5E4"
  }
];
function makeQrToken(id) {
  const num = id.slice(-4);
  const checksum = ((parseInt(num, 10) || 1234) * 37 + 91) % 8999 + 1e3;
  return `CL26-${num}-${checksum}`;
}
function createSeedDatabase() {
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const yesterdayDate = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const twoDaysAgoDate = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
  const users = [
    {
      id: "20260000",
      password: "Admin@2026",
      fullName: "Dr. Arturo B. Soriano",
      role: "admin",
      program: "IT Department Office",
      yearSection: "Administration",
      email: "admin.it@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20260000"),
      createdAt: "2026-08-01T08:00:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-pt-1", "bk-rs-1"]
    },
    {
      id: "20260001",
      password: "Pres@2026",
      fullName: "Elena M. Navarro",
      role: "president",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A (President)",
      email: "20260001@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20260001"),
      createdAt: "2026-08-10T08:30:00Z",
      borrowedBookIds: ["bk-pt-2"],
      bookmarkedBookIds: ["bk-pt-1", "bk-ns-1"]
    },
    {
      id: "20269001",
      password: "Prof@2026",
      fullName: "Prof. Ricardo D. Santos",
      role: "instructor",
      program: "Faculty \u2014 Platform Tech",
      yearSection: "IT213 / IT215",
      email: "r.santos@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20269001"),
      createdAt: "2026-08-02T09:00:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-pt-1", "bk-pt-3", "bk-we-2"]
    },
    {
      id: "20269002",
      password: "Inst@2026",
      fullName: "Prof. Clarissa V. Mendoza",
      role: "instructor",
      program: "Faculty \u2014 Data & Networks",
      yearSection: "IT214 / IT216",
      email: "c.mendoza@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20269002"),
      createdAt: "2026-08-02T09:15:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-db-1", "bk-ns-2"]
    },
    {
      id: "20261234",
      password: "Stud@2026",
      fullName: "Juan Carlos Reyes",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261234@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261234"),
      createdAt: "2026-08-12T08:00:00Z",
      borrowedBookIds: ["bk-pt-1"],
      bookmarkedBookIds: ["bk-pt-1", "bk-we-1"]
    },
    {
      id: "20261001",
      password: "Mara@2026",
      fullName: "Mara Isabel Villanueva",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261001@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261001"),
      createdAt: "2026-08-12T08:05:00Z",
      borrowedBookIds: ["bk-db-1"],
      bookmarkedBookIds: ["bk-db-2"]
    },
    {
      id: "20261002",
      password: "Kenj@2026",
      fullName: "Kenji Rafael Torres",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261002@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261002"),
      createdAt: "2026-08-12T08:10:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-cs-1"]
    },
    {
      id: "20261003",
      password: "Sofi@2026",
      fullName: "Sofia Camille Bautista",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261003@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261003"),
      createdAt: "2026-08-12T08:15:00Z",
      borrowedBookIds: ["bk-ns-1"],
      bookmarkedBookIds: ["bk-ns-1", "bk-ns-3"]
    },
    {
      id: "20261004",
      password: "Mark@2026",
      fullName: "Mark Anthony Dela Cruz",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261004@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261004"),
      createdAt: "2026-08-12T08:20:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-pt-2"]
    },
    {
      id: "20261005",
      password: "Alys@2026",
      fullName: "Alyssa Nicole Mercado",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-B",
      email: "20261005@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261005"),
      createdAt: "2026-08-12T08:25:00Z",
      borrowedBookIds: ["bk-we-1"],
      bookmarkedBookIds: ["bk-rs-2"]
    },
    {
      id: "20261006",
      password: "Dani@2026",
      fullName: "Daniel Gabriel Lim",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-B",
      email: "20261006@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261006"),
      createdAt: "2026-08-12T08:30:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-cs-2"]
    },
    {
      id: "20261007",
      password: "Kyla@2026",
      fullName: "Kyla Marie Aquino",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-B",
      email: "20261007@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261007"),
      createdAt: "2026-08-12T08:35:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-db-1"]
    },
    {
      id: "20261008",
      password: "Luis@2026",
      fullName: "Luis Miguel Pascual",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-B",
      email: "20261008@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261008"),
      createdAt: "2026-08-12T08:40:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: []
    },
    {
      id: "20261009",
      password: "Patr@2026",
      fullName: "Patricia Anne Castro",
      role: "student",
      program: "BS Information Technology",
      yearSection: "BSIT 2-A",
      email: "20261009@campusledger.edu",
      department: "Department of Information Technology",
      qrToken: makeQrToken("20261009"),
      createdAt: "2026-08-12T08:45:00Z",
      borrowedBookIds: [],
      bookmarkedBookIds: ["bk-rs-1"]
    }
  ];
  const courses = [
    {
      id: "crs-it213",
      code: "IT213",
      title: "Platform Technologies",
      instructorId: "20269001",
      instructorName: "Prof. Ricardo D. Santos",
      section: "BSIT 2-A",
      schedule: "Mon / Wed \xB7 08:30\u201310:00",
      room: "Lab 304",
      units: 3
    },
    {
      id: "crs-it214",
      code: "IT214",
      title: "Database Management Systems",
      instructorId: "20269002",
      instructorName: "Prof. Clarissa V. Mendoza",
      section: "BSIT 2-A",
      schedule: "Tue / Thu \xB7 10:30\u201312:00",
      room: "Lab 201",
      units: 3
    },
    {
      id: "crs-it215",
      code: "IT215",
      title: "Linux & Server Administration",
      instructorId: "20269001",
      instructorName: "Prof. Ricardo D. Santos",
      section: "BSIT 2-B",
      schedule: "Mon / Wed \xB7 13:00\u201314:30",
      room: "NetLab 102",
      units: 3
    },
    {
      id: "crs-it216",
      code: "IT216",
      title: "Network Fundamentals & Security",
      instructorId: "20269002",
      instructorName: "Prof. Clarissa V. Mendoza",
      section: "BSIT 2-B",
      schedule: "Tue / Thu \xB7 14:30\u201316:00",
      room: "NetLab 105",
      units: 3
    }
  ];
  const books = [
    // Category 1: Platform Technologies & DevOps
    {
      id: "bk-pt-1",
      title: "Docker Deep Dive: Containerization for Deployment",
      author: "Nigel Poulton",
      category: "platform-devops",
      edition: "4th Edition",
      year: 2025,
      isbn: "978-1-916585-00-4",
      pages: 392,
      callNumber: "QA76.76.C65 P68",
      availability: "Available",
      copiesTotal: 6,
      copiesBorrowed: 1,
      synopsis: "A comprehensive guide to building reproducible container images, writing clean Dockerfiles, mapping container ports, and running production workloads reliably on remote Linux servers.",
      chapters: [
        "1. Containers from 30,000 Feet",
        "2. Docker Architecture & Engine Setup",
        "3. Writing Efficient Multi-Stage Dockerfiles",
        "4. Container Networking, Ports & Firewalls",
        "5. Persisting State with Volumes & Bind Mounts",
        "6. Deploying & Inspecting Live Containers"
      ],
      keyTakeaways: [
        "Always minimize image layers and exclude node_modules via .dockerignore.",
        "Bind explicit container ports (e.g., -p 8080:3000) and verify with docker ps.",
        "Use docker logs and healthchecks for remote server diagnostics."
      ],
      courseRelevance: "Primary reference for IT213 Phase 3 & Phase 4 (Docker & VPS)."
    },
    {
      id: "bk-pt-2",
      title: "Pro Git: Practical Version Control & Collaboration",
      author: "Scott Chacon & Ben Straub",
      category: "platform-devops",
      edition: "2nd Edition",
      year: 2024,
      isbn: "978-1-4842-0077-3",
      pages: 512,
      callNumber: "QA76.76.V47 C43",
      availability: "Digital Copy",
      copiesTotal: 10,
      copiesBorrowed: 1,
      synopsis: "Master Git fundamentals, branching strategies, remote repository synchronization on GitHub, and clean commit discipline for individual and team software deployments.",
      chapters: [
        "1. Getting Started with Distributed Version Control",
        "2. Git Basics: Init, Stage, Commit, and Status",
        "3. Branching & Merging Workflows",
        "4. Working with GitHub Remotes & Origin",
        "5. Preparing Repositories with README.md"
      ],
      keyTakeaways: [
        "Write concise, meaningful commit messages describing why a change was made.",
        "Never commit secrets, API keys, or private SSH keys to public repositories."
      ],
      courseRelevance: "Primary reference for IT213 Phase 2 (GitHub Setup)."
    },
    {
      id: "bk-pt-3",
      title: "UNIX and Linux System Administration Handbook",
      author: "Evi Nemeth, Garth Snyder & Trent Hein",
      category: "platform-devops",
      edition: "5th Edition",
      year: 2024,
      isbn: "978-0-13-427755-4",
      pages: 1200,
      callNumber: "QA76.76.O63 N46",
      availability: "Reference Only",
      copiesTotal: 3,
      copiesBorrowed: 0,
      synopsis: "Authoritative manual on administering Linux servers, SSH key-based access, systemd services, package management, and UFW firewall rules on virtual private servers.",
      chapters: [
        "1. Booting, Processes, and Service Control",
        "2. SSH Hardening & Remote Access",
        "3. Users, Groups, and File Permissions",
        "4. Networking, Ports, and UFW Configuration"
      ],
      keyTakeaways: [
        "Always permit SSH (port 22) before activating UFW on a remote VPS.",
        "Keep application runtime processes isolated with least-privilege users."
      ],
      courseRelevance: "Supports IT213 Phase 4 & IT215 server labs."
    },
    // Category 2: Computer Science & Algorithms
    {
      id: "bk-cs-1",
      title: "Introduction to Algorithms",
      author: "Thomas H. Cormen, Charles E. Leiserson et al.",
      category: "cs-algorithms",
      edition: "4th Edition",
      year: 2023,
      isbn: "978-0-262-04630-5",
      pages: 1312,
      callNumber: "QA76.6 .I5858",
      availability: "Available",
      copiesTotal: 5,
      copiesBorrowed: 0,
      synopsis: "The classic institutional textbook covering asymptotic analysis, sorting, graph algorithms, hash tables, and greedy strategies with rigorous proofs and pseudocode.",
      chapters: [
        "1. The Role of Algorithms in Computing",
        "2. Growth of Functions & Big-O Notation",
        "3. Hash Tables & Direct Addressing",
        "4. Elementary Graph Algorithms"
      ],
      keyTakeaways: [
        "Model attendance lookups and QR token validation using O(1) hash maps.",
        "Analyze worst-case complexity before choosing search or sorting strategies."
      ],
      courseRelevance: "Foundational computing reference for BSIT 2nd Year."
    },
    {
      id: "bk-cs-2",
      title: "Grokking Algorithms: An Illustrated Guide",
      author: "Aditya Bhargava",
      category: "cs-algorithms",
      edition: "2nd Edition",
      year: 2024,
      isbn: "978-1-63343-853-8",
      pages: 320,
      callNumber: "QA76.9.A43 B43",
      availability: "Digital Copy",
      copiesTotal: 8,
      copiesBorrowed: 0,
      synopsis: "Visual, approachable guide to binary search, recursion, breadth-first search, and dynamic programming designed for undergraduate learners.",
      chapters: [
        "1. Binary Search & Selection Sort",
        "2. Recursion & Call Stack Fundamentals",
        "3. Quicksort & Divide-and-Conquer",
        "4. Breadth-First Search & Dijkstra"
      ],
      keyTakeaways: [
        "Visual diagrams clarify pointer and state transitions in real software.",
        "Choosing the right data structure often simplifies algorithm design."
      ],
      courseRelevance: "Recommended study companion for data structures."
    },
    {
      id: "bk-cs-3",
      title: "Discrete Mathematics and Its Applications",
      author: "Kenneth H. Rosen",
      category: "cs-algorithms",
      edition: "8th Edition",
      year: 2023,
      isbn: "978-1-259-67651-2",
      pages: 1120,
      callNumber: "QA39.3 .R67",
      availability: "Available",
      copiesTotal: 4,
      copiesBorrowed: 0,
      synopsis: "Covers propositional logic, sets, relations, functions, combinatorics, and graph theory underpinning database queries and software verification.",
      chapters: [
        "1. Logic and Proofs",
        "2. Basic Structures: Sets, Functions & Sequences",
        "3. Relations & Equivalence Classes",
        "4. Graphs & Trees"
      ],
      keyTakeaways: [
        "Boolean logic translates directly into access-control and filter predicates.",
        "Relational algebra provides the mathematical basis for SQL joins."
      ],
      courseRelevance: "Core mathematical foundation for IT majors."
    },
    // Category 3: Database & Information Systems
    {
      id: "bk-db-1",
      title: "Database System Concepts",
      author: "Abraham Silberschatz, Henry F. Korth & S. Sudarshan",
      category: "database-systems",
      edition: "7th Edition",
      year: 2024,
      isbn: "978-0-07-802215-9",
      pages: 1376,
      callNumber: "QA76.9.D3 S563",
      availability: "Available",
      copiesTotal: 6,
      copiesBorrowed: 1,
      synopsis: "Thorough coverage of entity-relationship modeling, relational algebra, SQL constraints, indexing, normalization, and ACID transaction management.",
      chapters: [
        "1. Introduction to Relational Databases",
        "2. Entity-Relationship Data Modeling",
        "3. Relational Schema Normalization (1NF\u2013BCNF)",
        "4. Transactions, Concurrency & Recovery"
      ],
      keyTakeaways: [
        "Normalize attendance records to prevent duplicated student metadata anomalies.",
        "Enforce unique constraints on (studentId, courseId, date) pairs."
      ],
      courseRelevance: "Primary textbook for IT214 Database Management Systems."
    },
    {
      id: "bk-db-2",
      title: "SQL Performance Explained",
      author: "Markus Winand",
      category: "database-systems",
      edition: "1st Edition (Rev.)",
      year: 2023,
      isbn: "978-3-9503078-2-5",
      pages: 204,
      callNumber: "QA76.73.S67 W56",
      availability: "Digital Copy",
      copiesTotal: 10,
      copiesBorrowed: 0,
      synopsis: "Practical handbook focused on B-tree indexing, composite key ordering, query execution plans, and high-speed reporting aggregations.",
      chapters: [
        "1. Anatomy of an Index",
        "2. The WHERE Clause & Composite Keys",
        "3. Sorting, Grouping & Pagination",
        "4. Avoiding Full Table Scans"
      ],
      keyTakeaways: [
        "Order composite index columns by equality filters before range filters.",
        "Inspect execution plans whenever reporting queries exceed 100ms."
      ],
      courseRelevance: "Advanced reference for IT214 query tuning labs."
    },
    {
      id: "bk-db-3",
      title: "Designing Data-Intensive Applications",
      author: "Martin Kleppmann",
      category: "database-systems",
      edition: "1st Edition",
      year: 2022,
      isbn: "978-1-449-37332-0",
      pages: 616,
      callNumber: "QA76.9.D32 K54",
      availability: "Reference Only",
      copiesTotal: 2,
      copiesBorrowed: 0,
      synopsis: "Examines reliability, scalability, maintainability, replication, partitioning, and consistency trade-offs across modern storage engines.",
      chapters: [
        "1. Reliable, Scalable, and Maintainable Applications",
        "2. Data Models & Query Languages",
        "3. Storage Engines & Retrieval",
        "4. Consistency & Consensus"
      ],
      keyTakeaways: [
        "Design systems to stay accurate under partial failures and restarts.",
        "Distinguish audit logs (append-only) from mutable profile state."
      ],
      courseRelevance: "Supplemental reading for system architecture capstone."
    },
    // Category 4: Networking & Cybersecurity
    {
      id: "bk-ns-1",
      title: "Computer Networking: A Top-Down Approach",
      author: "James F. Kurose & Keith W. Ross",
      category: "networking-security",
      edition: "8th Edition",
      year: 2024,
      isbn: "978-0-13-668155-7",
      pages: 800,
      callNumber: "TK5105.875.I57 K88",
      availability: "Available",
      copiesTotal: 5,
      copiesBorrowed: 1,
      synopsis: "Introduces HTTP, DNS, TCP/UDP transport, IP addressing, routing protocols, and network security starting from everyday web applications down to the physical link.",
      chapters: [
        "1. Computer Networks & the Internet",
        "2. Application Layer: HTTP, REST & DNS",
        "3. Transport Layer: TCP Handshakes & Ports",
        "4. Network Layer: IPv4, Subnets & Routing"
      ],
      keyTakeaways: [
        "Map URLs, IP addresses, and TCP ports accurately during deployment testing.",
        "Understand reverse proxies and HTTP status codes for API debugging."
      ],
      courseRelevance: "Primary textbook for IT216 Network Fundamentals."
    },
    {
      id: "bk-ns-2",
      title: "Serious Cryptography: Practical Modern Security",
      author: "Jean-Philippe Aumasson",
      category: "networking-security",
      edition: "2nd Edition",
      year: 2024,
      isbn: "978-1-7185-0384-7",
      pages: 344,
      callNumber: "QA76.9.A25 A96",
      availability: "Digital Copy",
      copiesTotal: 6,
      copiesBorrowed: 0,
      synopsis: "Clear, modern treatment of symmetric encryption, cryptographic hashing, password storage, TLS certificates, and common implementation pitfalls.",
      chapters: [
        "1. Randomness & Cryptographic Tokens",
        "2. Password Hashing & Key Derivation",
        "3. Authenticated Encryption & Signatures",
        "4. TLS in Web Deployments"
      ],
      keyTakeaways: [
        "Use production-grade hashing (Argon2/bcrypt) for real user credentials.",
        "Sign QR pass tokens to reduce simple manual forgery in live systems."
      ],
      courseRelevance: "Supports IT216 & IT213 Video Guideline #8 (security)."
    },
    {
      id: "bk-ns-3",
      title: "Linux Firewalls & Network Access Control",
      author: "Michael Rash",
      category: "networking-security",
      edition: "2nd Edition",
      year: 2023,
      isbn: "978-1-59327-141-1",
      pages: 328,
      callNumber: "TK5105.59 .R37",
      availability: "Available",
      copiesTotal: 3,
      copiesBorrowed: 0,
      synopsis: "Practical guidance on configuring host firewalls, packet filtering, port exposure auditing, and intrusion prevention on Ubuntu/Debian servers.",
      chapters: [
        "1. Default-Deny Firewall Philosophy",
        "2. Allowing Only Required Service Ports",
        "3. Rate Limiting SSH & HTTP Endpoints",
        "4. Monitoring Access & Blocked Attempts"
      ],
      keyTakeaways: [
        "Expose only required public ports (e.g., 22, 80, 443, or lab port 8080).",
        "Verify connectivity from an external client device after enabling UFW."
      ],
      courseRelevance: "Directly aligns with IT213 Phase 4 & Phase 5."
    },
    // Category 5: Web & Software Engineering
    {
      id: "bk-we-1",
      title: "Learning TypeScript: Enhance Web Development",
      author: "Josh Goldberg",
      category: "web-software",
      edition: "1st Edition",
      year: 2023,
      isbn: "978-1-098-11033-8",
      pages: 320,
      callNumber: "QA76.73.J39 G65",
      availability: "Available",
      copiesTotal: 7,
      copiesBorrowed: 1,
      synopsis: "Builds strong static-typing intuition across interfaces, discriminated unions, generics, and type-safe API contracts between React frontends and Node backends.",
      chapters: [
        "1. From JavaScript to Type Safety",
        "2. Interfaces, Unions & Literal Types",
        "3. Generics & Reusable Utilities",
        "4. Type-Safe Express & React Patterns"
      ],
      keyTakeaways: [
        "Share domain interfaces between frontend and backend to prevent mismatches.",
        "Use strict unions for finite roles and attendance status values."
      ],
      courseRelevance: "Applied directly inside the CampusLedger codebase."
    },
    {
      id: "bk-we-2",
      title: "Clean Architecture: Software Structure & Design",
      author: "Robert C. Martin",
      category: "web-software",
      edition: "1st Edition",
      year: 2022,
      isbn: "978-0-13-449416-6",
      pages: 432,
      callNumber: "QA76.758 .M37",
      availability: "Reference Only",
      copiesTotal: 3,
      copiesBorrowed: 0,
      synopsis: "Defines timeless architectural boundaries separating business rules from frameworks, user interfaces, and persistence layers.",
      chapters: [
        "1. Design vs. Architecture",
        "2. Dependency Inversion & Boundaries",
        "3. Component Cohesion Principles",
        "4. Decoupling Storage & Presentation"
      ],
      keyTakeaways: [
        "Organize components cleanly by role and workflow rather than monolith files.",
        "Keep data-access modules replaceable when migrating storage engines."
      ],
      courseRelevance: "Recommended for software engineering & capstone reviews."
    },
    {
      id: "bk-we-3",
      title: "Designing Web APIs: Building APIs Developers Love",
      author: "Brenda Jin, Saurabh Sahni & Amir Shevat",
      category: "web-software",
      edition: "1st Edition",
      year: 2023,
      isbn: "978-1-492-02692-1",
      pages: 256,
      callNumber: "TK5105.888 .J56",
      availability: "Digital Copy",
      copiesTotal: 9,
      copiesBorrowed: 0,
      synopsis: "Covers REST resource naming, HTTP status semantics, input validation, authentication headers, and clear error responses.",
      chapters: [
        "1. Principles of Resource-Oriented APIs",
        "2. Request Validation & Error Contracts",
        "3. Authentication & Role Authorization",
        "4. Versioning & Operational Documentation"
      ],
      keyTakeaways: [
        "Validate every ID, role, and attendance payload on the server side.",
        "Return actionable error messages without leaking internal stack traces."
      ],
      courseRelevance: "Guides full-stack Express API integration."
    },
    // Category 6: Academic Research & General Education
    {
      id: "bk-rs-1",
      title: "Research Design: Qualitative, Quantitative & Mixed",
      author: "John W. Creswell & J. David Creswell",
      category: "research-gened",
      edition: "6th Edition",
      year: 2024,
      isbn: "978-1-0718-1794-0",
      pages: 320,
      callNumber: "H62 .C696",
      availability: "Available",
      copiesTotal: 5,
      copiesBorrowed: 0,
      synopsis: "Structured guide to framing problem statements, writing literature reviews, selecting research instruments, and validating software evaluation results.",
      chapters: [
        "1. Selecting a Research Approach",
        "2. Reviewing Literature & Citations",
        "3. Purpose Statements & Research Questions",
        "4. Evaluating System Usability & Outcomes"
      ],
      keyTakeaways: [
        "Ground system objectives in measurable institutional pain points.",
        "Document evaluation rubrics transparently prior to user testing."
      ],
      courseRelevance: "Supports IT research papers & PIT documentation."
    },
    {
      id: "bk-rs-2",
      title: "Ethics in Information Technology",
      author: "George W. Reynolds",
      category: "research-gened",
      edition: "6th Edition",
      year: 2023,
      isbn: "978-1-337-40587-4",
      pages: 528,
      callNumber: "QA76.9.M65 R49",
      availability: "Digital Copy",
      copiesTotal: 10,
      copiesBorrowed: 0,
      synopsis: "Examines student data privacy, responsible credential handling, intellectual property, and ethical governance of institutional records.",
      chapters: [
        "1. Professional Responsibility in Computing",
        "2. Privacy & Personal Record Protection",
        "3. Credential Confidentiality & Access Control",
        "4. Academic Integrity & Software Attribution"
      ],
      keyTakeaways: [
        "Protect sensitive student credentials and avoid exposing them in demos.",
        "Maintain clear audit trails whenever attendance records are modified."
      ],
      courseRelevance: "Aligns with academic governance & PIT Guideline #8."
    },
    {
      id: "bk-rs-3",
      title: "Technical Writing for Engineers & IT Professionals",
      author: "Gerald J. Alred, Charles T. Brusaw & Walter E. Oliu",
      category: "research-gened",
      edition: "12th Edition",
      year: 2024,
      isbn: "978-1-319-10715-0",
      pages: 640,
      callNumber: "T11 .A38",
      availability: "Available",
      copiesTotal: 4,
      copiesBorrowed: 0,
      synopsis: "Practical handbook for producing formal README files, deployment walkthroughs, technical manuals, and concise executive presentations.",
      chapters: [
        "1. Structuring Technical READMEs & Setup Guides",
        "2. Writing Clear Step-by-Step Procedures",
        "3. Presenting Screenshots, Diagrams & Rubrics",
        "4. Revising for Precision & Conciseness"
      ],
      keyTakeaways: [
        "Lead every deployment README with prerequisites, ports, and run commands.",
        "Match tutorial narration directly to visible screen actions."
      ],
      courseRelevance: "Supports IT213 video presentation & README deliverable."
    }
  ];
  const attendance = [
    // Today IT213 - some scanned by President awaiting verification, some already confirmed
    {
      id: "att-1",
      studentId: "20261234",
      studentName: "Juan Carlos Reyes",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: today,
      timeLogged: "08:22:14",
      status: "present",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "Verified via student QR pass at Lab 304 entrance",
      verifiedByInstructor: false
    },
    {
      id: "att-2",
      studentId: "20261001",
      studentName: "Mara Isabel Villanueva",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: today,
      timeLogged: "08:25:48",
      status: "present",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "On time \u2014 QR scan confirmed",
      verifiedByInstructor: false
    },
    {
      id: "att-3",
      studentId: "20261002",
      studentName: "Kenji Rafael Torres",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: today,
      timeLogged: "08:41:09",
      status: "late",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "Arrived 11 minutes after roll call",
      verifiedByInstructor: false
    },
    {
      id: "att-4",
      studentId: "20261003",
      studentName: "Sofia Camille Bautista",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: today,
      timeLogged: "08:28:30",
      status: "present",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "QR pass scanned by department president",
      verifiedByInstructor: false
    },
    // Earlier submitted batch — IT213 yesterday
    {
      id: "att-5",
      studentId: "20261234",
      studentName: "Juan Carlos Reyes",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "present",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "Completed Dockerfile lab exercise",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    {
      id: "att-6",
      studentId: "20261001",
      studentName: "Mara Isabel Villanueva",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "present",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "Submitted GitHub repo URL",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    {
      id: "att-7",
      studentId: "20261002",
      studentName: "Kenji Rafael Torres",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "present",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    {
      id: "att-8",
      studentId: "20261003",
      studentName: "Sofia Camille Bautista",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "excused",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "Medical certificate submitted to office",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    {
      id: "att-9",
      studentId: "20261004",
      studentName: "Mark Anthony Dela Cruz",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "absent",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "Unexcused absence; follow-up sent",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    {
      id: "att-10",
      studentId: "20261009",
      studentName: "Patricia Anne Castro",
      yearSection: "BSIT 2-A",
      courseId: "crs-it213",
      courseCode: "IT213",
      date: yesterdayDate,
      timeLogged: "08:30:00",
      status: "late",
      source: "manual_instructor",
      recordedById: "20269001",
      recordedByName: "Prof. Ricardo D. Santos",
      recordedByRole: "instructor",
      remarks: "Arrived 08:47 AM",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it213-1"
    },
    // Earlier IT214 submitted batch
    {
      id: "att-11",
      studentId: "20261234",
      studentName: "Juan Carlos Reyes",
      yearSection: "BSIT 2-A",
      courseId: "crs-it214",
      courseCode: "IT214",
      date: twoDaysAgoDate,
      timeLogged: "10:30:00",
      status: "present",
      source: "manual_instructor",
      recordedById: "20269002",
      recordedByName: "Prof. Clarissa V. Mendoza",
      recordedByRole: "instructor",
      remarks: "ERD normalization worksheet completed",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it214-1"
    },
    {
      id: "att-12",
      studentId: "20261001",
      studentName: "Mara Isabel Villanueva",
      yearSection: "BSIT 2-A",
      courseId: "crs-it214",
      courseCode: "IT214",
      date: twoDaysAgoDate,
      timeLogged: "10:30:00",
      status: "present",
      source: "manual_instructor",
      recordedById: "20269002",
      recordedByName: "Prof. Clarissa V. Mendoza",
      recordedByRole: "instructor",
      remarks: "",
      verifiedByInstructor: true,
      submissionBatchId: "sub-it214-1"
    },
    {
      id: "att-13",
      studentId: "20261005",
      studentName: "Alyssa Nicole Mercado",
      yearSection: "BSIT 2-B",
      courseId: "crs-it215",
      courseCode: "IT215",
      date: yesterdayDate,
      timeLogged: "13:02:11",
      status: "present",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "SSH configuration lab checked",
      verifiedByInstructor: true
    },
    {
      id: "att-14",
      studentId: "20261006",
      studentName: "Daniel Gabriel Lim",
      yearSection: "BSIT 2-B",
      courseId: "crs-it215",
      courseCode: "IT215",
      date: yesterdayDate,
      timeLogged: "13:04:55",
      status: "present",
      source: "qr_president",
      recordedById: "20260001",
      recordedByName: "Elena M. Navarro",
      recordedByRole: "president",
      remarks: "",
      verifiedByInstructor: true
    }
  ];
  const submissions = [
    {
      id: "sub-it213-1",
      courseId: "crs-it213",
      courseCode: "IT213",
      courseTitle: "Platform Technologies",
      section: "BSIT 2-A",
      date: yesterdayDate,
      topic: "Phase 3: Dockerfile Construction & Container Port Mapping",
      submittedById: "20269001",
      submittedByName: "Prof. Ricardo D. Santos",
      submittedAt: `${yesterdayDate}T10:05:00Z`,
      presentCount: 3,
      lateCount: 1,
      excusedCount: 1,
      absentCount: 1,
      totalStudents: 6,
      notes: "Official attendance sheet locked after Lab 304 check."
    },
    {
      id: "sub-it214-1",
      courseId: "crs-it214",
      courseCode: "IT214",
      courseTitle: "Database Management Systems",
      section: "BSIT 2-A",
      date: twoDaysAgoDate,
      topic: "Relational Schema Design & Normalization (1NF\u20133NF)",
      submittedById: "20269002",
      submittedByName: "Prof. Clarissa V. Mendoza",
      submittedAt: `${twoDaysAgoDate}T12:10:00Z`,
      presentCount: 2,
      lateCount: 0,
      excusedCount: 0,
      absentCount: 0,
      totalStudents: 2,
      notes: "Verified alongside student lab submissions."
    }
  ];
  const qrSessions = [
    {
      id: "qrs-1",
      courseId: "crs-it213",
      courseCode: "IT213",
      section: "BSIT 2-A",
      date: today,
      topic: "Phase 4: Remote Server Deployment & UFW Verification",
      sessionCode: "CL-IT213-2026",
      createdById: "20269001",
      createdByName: "Prof. Ricardo D. Santos",
      createdAt: new Date(Date.now() - 20 * 6e4).toISOString(),
      expiresAt: new Date(Date.now() + 4 * 36e5).toISOString(),
      active: true,
      attendeeIds: ["20261234", "20261001"]
    }
  ];
  const announcements = [
    {
      id: "ann-1",
      title: "IT213 PIT Recorded Tutorial Video Deadline",
      body: "Submit your shareable Google Drive link containing GitHub repository setup, Dockerfile build, remote VPS deployment, and live browser testing before December 29, 2026 at 12:00 NN. File format: IT213_PIT_Section_LastName_FirstName.",
      courseCode: "IT213",
      authorId: "20269001",
      authorName: "Prof. Ricardo D. Santos",
      authorRole: "instructor",
      category: "Submission",
      createdAt: `${today}T07:45:00Z`
    },
    {
      id: "ann-2",
      title: "Department QR Attendance Roll Call Protocol",
      body: "Students must present their personal CampusLedger QR pass (2026-series ID) to the Department President upon entering Lab 304. Instructors verify scanned records and submit the finalized attendance ledger after each session.",
      courseCode: "ALL",
      authorId: "20260001",
      authorName: "Elena M. Navarro",
      authorRole: "president",
      category: "Notice",
      createdAt: `${yesterdayDate}T16:20:00Z`
    },
    {
      id: "ann-3",
      title: "Recommended Readings Added to Platform & DevOps Shelf",
      body: "Review Docker Deep Dive (Ch. 3\u20134) and Pro Git (Ch. 2 & 4) inside the Books Library prior to recording your deployment walkthrough.",
      courseCode: "IT213",
      authorId: "20269001",
      authorName: "Prof. Ricardo D. Santos",
      authorRole: "instructor",
      category: "Reading",
      createdAt: `${twoDaysAgoDate}T11:00:00Z`
    },
    {
      id: "ann-4",
      title: "Credential Privacy Reminder for Video Recording",
      body: "Per IT213 Video Recording Guideline #8, keep passwords masked in the Admin Credential Directory and avoid displaying private SSH keys or API tokens on screen during your recorded demonstration.",
      courseCode: "IT213",
      authorId: "20260000",
      authorName: "Dr. Arturo B. Soriano",
      authorRole: "admin",
      category: "Notice",
      createdAt: `${yesterdayDate}T09:15:00Z`
    }
  ];
  const audit = [
    {
      id: "aud-1",
      timestamp: `${today}T08:22:14Z`,
      actorId: "20260001",
      actorName: "Elena M. Navarro",
      actorRole: "president",
      action: "QR_SCAN_RECORDED",
      detail: "Detected student 20261234 (Juan Carlos Reyes) for IT213 as present."
    },
    {
      id: "aud-2",
      timestamp: `${yesterdayDate}T10:05:00Z`,
      actorId: "20269001",
      actorName: "Prof. Ricardo D. Santos",
      actorRole: "instructor",
      action: "ATTENDANCE_SUBMITTED",
      detail: "Submitted official IT213 BSIT 2-A ledger (6 students, 3 present)."
    },
    {
      id: "aud-3",
      timestamp: `${twoDaysAgoDate}T12:10:00Z`,
      actorId: "20269002",
      actorName: "Prof. Clarissa V. Mendoza",
      actorRole: "instructor",
      action: "ATTENDANCE_SUBMITTED",
      detail: "Submitted official IT214 BSIT 2-A ledger (2 students, 2 present)."
    }
  ];
  return {
    users,
    courses,
    attendance,
    submissions,
    qrSessions,
    books,
    announcements,
    audit,
    sessions: {}
  };
}

// server/store.ts
import fs from "fs";
import path from "path";
import crypto from "crypto";
var DATA_DIR = path.resolve(process.cwd(), "data");
var DB_PATH = path.join(DATA_DIR, "campusledger.json");
var dbCache = null;
function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function loadDb() {
  if (dbCache) return dbCache;
  ensureDir();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.books)) {
        if (!parsed.sessions) parsed.sessions = {};
        if (!parsed.audit) parsed.audit = [];
        dbCache = parsed;
        return dbCache;
      }
    } catch {
    }
  }
  const seed = createSeedDatabase();
  dbCache = seed;
  saveDb(seed);
  return dbCache;
}
function saveDb(db) {
  ensureDir();
  dbCache = db;
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpPath, DB_PATH);
}
function sanitizeUser(user) {
  const { password: _password, ...rest } = user;
  return rest;
}
function generateSessionToken() {
  return crypto.randomBytes(24).toString("hex");
}
function generateQrToken(id) {
  const num = id.slice(-4).padStart(4, "0");
  const rand = crypto.randomInt(1e3, 9999);
  return `CL26-${num}-${rand}`;
}
function generateNextStudentId(db) {
  const studentNums = db.users.map((u) => u.id).filter((id) => /^2026\d{4}$/.test(id)).map((id) => parseInt(id.slice(4), 10)).filter((n) => n >= 1e3 && n < 9e3);
  const maxNum = studentNums.length > 0 ? Math.max(...studentNums) : 1009;
  const next = maxNum + 1;
  return `2026${String(next).padStart(4, "0")}`;
}
function logAudit(db, actor, action, detail) {
  db.audit.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    detail
  });
  if (db.audit.length > 200) {
    db.audit = db.audit.slice(0, 200);
  }
}
function isValidCampusId(id) {
  return /^2026\d{4,}$/.test(id.trim());
}
function extractStudentIdFromQr(payload) {
  const trimmed = payload.trim();
  if (!trimmed) return null;
  if (trimmed.includes("|")) {
    const parts = trimmed.split("|").map((p) => p.trim());
    if (parts[0] === "CAMPUSLEDGER" && parts[1] && /^2026\d{4,}$/.test(parts[1])) {
      return { id: parts[1], token: parts[2] };
    }
  }
  const match = trimmed.match(/2026\d{4,}/);
  if (match) {
    return { id: match[0] };
  }
  return null;
}

// server.ts
var PORT = Number(process.env.PORT || 3e3);
var isProduction = process.env.NODE_ENV === "production";
function getBearerToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}
function attachUser(req, _res, next) {
  const token = getBearerToken(req);
  if (token) {
    const db = loadDb();
    const sess = db.sessions[token];
    if (sess) {
      const user = db.users.find((u) => u.id === sess.userId);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
  }
  next();
}
function requireAuth(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required. Please sign in with your 2026-series ID." });
    return;
  }
  next();
}
function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "You do not have permission to perform this action." });
      return;
    }
    next();
  };
}
async function startServer() {
  loadDb();
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(attachUser);
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "CampusLedger", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app.get("/api/bootstrap", (_req, res) => {
    const db = loadDb();
    res.json({
      categories: BOOK_CATEGORIES,
      booksCount: db.books.length,
      courses: db.courses,
      stats: {
        students: db.users.filter((u) => u.role === "student").length,
        officers: db.users.filter((u) => u.role === "president").length,
        instructors: db.users.filter((u) => u.role === "instructor").length,
        books: db.books.length,
        categories: BOOK_CATEGORIES.length,
        submissions: db.submissions.length
      }
    });
  });
  app.post("/api/auth/login", (req, res) => {
    const { id, password } = req.body ?? {};
    const cleanId = String(id ?? "").trim();
    const cleanPassword = String(password ?? "");
    if (!cleanId || !cleanPassword) {
      res.status(400).json({ error: "Please enter both your 2026-series ID number and password." });
      return;
    }
    if (!isValidCampusId(cleanId)) {
      res.status(400).json({ error: "ID numbers must start with 2026 followed by at least 4 digits (e.g., 20261234)." });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === cleanId);
    if (!user || user.password !== cleanPassword) {
      res.status(401).json({ error: "Invalid ID number or password. Please verify your credentials." });
      return;
    }
    const token = generateSessionToken();
    db.sessions[token] = { userId: user.id, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    logAudit(db, user, "USER_SIGN_IN", `Signed in to ${user.role} portal.`);
    saveDb(db);
    res.json({
      token,
      user: user.role === "admin" ? user : sanitizeUser(user)
    });
  });
  app.post("/api/auth/register", (req, res) => {
    const { id, fullName, password, yearSection, email, program } = req.body ?? {};
    const cleanName = String(fullName ?? "").trim();
    const cleanPassword = String(password ?? "").trim();
    if (!cleanName || cleanPassword.length < 4) {
      res.status(400).json({ error: "Full name and a password of at least 4 characters are required." });
      return;
    }
    const db = loadDb();
    const assignedId = id && String(id).trim() ? String(id).trim() : generateNextStudentId(db);
    if (!isValidCampusId(assignedId)) {
      res.status(400).json({ error: "Student ID must start with 2026 followed by at least 4 digits (e.g., 20261234)." });
      return;
    }
    if (db.users.some((u) => u.id === assignedId)) {
      res.status(409).json({ error: `Account ID ${assignedId} is already registered.` });
      return;
    }
    const newUser = {
      id: assignedId,
      password: cleanPassword,
      fullName: cleanName,
      role: "student",
      program: String(program || "BS Information Technology").trim(),
      yearSection: String(yearSection || "BSIT 2-A").trim(),
      email: String(email || `${assignedId}@campusledger.edu`).trim(),
      department: "Department of Information Technology",
      qrToken: generateQrToken(assignedId),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      borrowedBookIds: [],
      bookmarkedBookIds: []
    };
    db.users.push(newUser);
    const token = generateSessionToken();
    db.sessions[token] = { userId: newUser.id, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    logAudit(db, newUser, "STUDENT_REGISTERED", `Registered new student account ${assignedId}.`);
    saveDb(db);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser)
    });
  });
  app.get("/api/auth/me", requireAuth, (req, res) => {
    const user = req.user;
    res.json({ user: user.role === "admin" ? user : sanitizeUser(user) });
  });
  app.post("/api/auth/logout", (req, res) => {
    const token = getBearerToken(req);
    if (token) {
      const db = loadDb();
      delete db.sessions[token];
      saveDb(db);
    }
    res.json({ ok: true });
  });
  app.get("/api/users", requireAuth, (req, res) => {
    const db = loadDb();
    const isAdmin = req.user.role === "admin";
    const roleFilter = req.query.role ? String(req.query.role) : "";
    let list = db.users;
    if (roleFilter && roleFilter !== "all") {
      list = list.filter((u) => u.role === roleFilter);
    }
    res.json({
      users: list.map((u) => isAdmin ? u : sanitizeUser(u))
    });
  });
  app.post("/api/users", requireRoles("admin"), (req, res) => {
    const { id, fullName, password, role, program, yearSection, email } = req.body ?? {};
    const db = loadDb();
    const cleanName = String(fullName ?? "").trim();
    const cleanPassword = String(password ?? "").trim() || "Pass@2026";
    const allowedRoles = ["student", "president", "instructor", "admin"];
    const targetRole = allowedRoles.includes(role) ? role : "student";
    if (!cleanName) {
      res.status(400).json({ error: "Full name is required." });
      return;
    }
    const assignedId = id && String(id).trim() ? String(id).trim() : generateNextStudentId(db);
    if (!isValidCampusId(assignedId)) {
      res.status(400).json({ error: "ID must start with 2026 followed by digits (e.g., 20261234)." });
      return;
    }
    if (db.users.some((u) => u.id === assignedId)) {
      res.status(409).json({ error: `User ID ${assignedId} already exists.` });
      return;
    }
    const created = {
      id: assignedId,
      password: cleanPassword,
      fullName: cleanName,
      role: targetRole,
      program: String(program || "BS Information Technology").trim(),
      yearSection: String(yearSection || (targetRole === "student" ? "BSIT 2-A" : targetRole)).trim(),
      email: String(email || `${assignedId}@campusledger.edu`).trim(),
      department: "Department of Information Technology",
      qrToken: generateQrToken(assignedId),
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      borrowedBookIds: [],
      bookmarkedBookIds: []
    };
    db.users.push(created);
    logAudit(db, req.user, "ADMIN_CREATE_USER", `Created ${targetRole} account ${assignedId} (${cleanName}).`);
    saveDb(db);
    res.status(201).json({ user: created });
  });
  app.patch("/api/users/:id", requireAuth, (req, res) => {
    const targetId = req.params.id;
    const isAdmin = req.user.role === "admin";
    const isSelf = req.user.id === targetId;
    if (!isAdmin && !isSelf) {
      res.status(403).json({ error: "You can only update your own account." });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.id === targetId);
    if (!user) {
      res.status(404).json({ error: "User account not found." });
      return;
    }
    const { fullName, password, role, program, yearSection, email, rotateQr } = req.body ?? {};
    if (typeof fullName === "string" && fullName.trim()) user.fullName = fullName.trim();
    if (typeof email === "string" && email.trim()) user.email = email.trim();
    if (typeof program === "string" && program.trim()) user.program = program.trim();
    if (typeof yearSection === "string" && yearSection.trim()) user.yearSection = yearSection.trim();
    if (typeof password === "string" && password.trim().length >= 4) user.password = password.trim();
    if (isAdmin && role && ["student", "president", "instructor", "admin"].includes(role)) {
      user.role = role;
    }
    if (rotateQr) {
      user.qrToken = generateQrToken(user.id);
    }
    logAudit(
      db,
      req.user,
      isAdmin ? "ADMIN_UPDATE_USER" : "USER_UPDATE_PROFILE",
      `Updated account ${user.id}${password ? " (password changed)" : ""}.`
    );
    saveDb(db);
    res.json({ user: isAdmin ? user : sanitizeUser(user) });
  });
  app.delete("/api/users/:id", requireRoles("admin"), (req, res) => {
    const targetId = req.params.id;
    if (targetId === req.user.id) {
      res.status(400).json({ error: "You cannot delete the currently signed-in admin account." });
      return;
    }
    const db = loadDb();
    const idx = db.users.findIndex((u) => u.id === targetId);
    if (idx === -1) {
      res.status(404).json({ error: "Account not found." });
      return;
    }
    const [removed] = db.users.splice(idx, 1);
    Object.keys(db.sessions).forEach((t) => {
      if (db.sessions[t]?.userId === targetId) delete db.sessions[t];
    });
    logAudit(db, req.user, "ADMIN_DELETE_USER", `Deleted account ${removed.id} (${removed.fullName}).`);
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/courses", requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ courses: db.courses });
  });
  app.get("/api/attendance", requireAuth, (req, res) => {
    const db = loadDb();
    let records = [...db.attendance];
    if (req.user.role === "student") {
      records = records.filter((r) => r.studentId === req.user.id);
    } else if (req.query.studentId) {
      records = records.filter((r) => r.studentId === String(req.query.studentId));
    }
    if (req.query.courseId && req.query.courseId !== "all") {
      records = records.filter((r) => r.courseId === String(req.query.courseId));
    }
    if (req.query.date && req.query.date !== "all") {
      records = records.filter((r) => r.date === String(req.query.date));
    }
    if (req.query.status && req.query.status !== "all") {
      records = records.filter((r) => r.status === String(req.query.status));
    }
    records.sort((a, b) => `${b.date} ${b.timeLogged}`.localeCompare(`${a.date} ${a.timeLogged}`));
    res.json({ attendance: records });
  });
  app.post("/api/attendance/scan", requireRoles("president", "instructor", "admin"), (req, res) => {
    const { qrPayload, courseId, date, status, remarks } = req.body ?? {};
    const parsed = extractStudentIdFromQr(String(qrPayload ?? ""));
    if (!parsed) {
      res.status(400).json({ error: "Invalid QR code or ID. Expected format CAMPUSLEDGER|2026XXXX|... or a 2026-series ID." });
      return;
    }
    const db = loadDb();
    const student = db.users.find((u) => u.id === parsed.id);
    if (!student) {
      res.status(404).json({ error: `No registered account found with ID ${parsed.id}.` });
      return;
    }
    if (student.role !== "student" && student.role !== "president") {
      res.status(400).json({ error: `Account ${student.id} (${student.role}) is not a student attendance pass.` });
      return;
    }
    if (parsed.token && parsed.token !== student.qrToken) {
      res.status(400).json({ error: "QR pass token mismatch. Please ask the student to refresh their Digital Pass." });
      return;
    }
    const course = db.courses.find((c) => c.id === courseId) || db.courses[0];
    const logDate = String(date || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
    const timeLogged = (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
    const allowedStatuses = ["present", "late", "excused", "absent"];
    const finalStatus = allowedStatuses.includes(status) ? status : "present";
    const isInstructor = req.user.role === "instructor";
    const existing = db.attendance.find(
      (r) => r.studentId === student.id && r.courseId === course.id && r.date === logDate
    );
    if (existing) {
      existing.status = finalStatus;
      existing.timeLogged = timeLogged;
      existing.source = isInstructor ? "qr_instructor" : "qr_president";
      existing.recordedById = req.user.id;
      existing.recordedByName = req.user.fullName;
      existing.recordedByRole = req.user.role;
      existing.remarks = String(remarks ?? existing.remarks ?? "Updated via QR scan").trim();
      if (isInstructor) existing.verifiedByInstructor = true;
      logAudit(db, req.user, "QR_SCAN_UPDATED", `Re-scanned ${student.id} (${student.fullName}) in ${course.code} as ${finalStatus}.`);
      saveDb(db);
      res.json({ record: existing, student: sanitizeUser(student), updated: true });
      return;
    }
    const record = {
      id: `att-${crypto2.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      studentName: student.fullName,
      yearSection: student.yearSection,
      courseId: course.id,
      courseCode: course.code,
      date: logDate,
      timeLogged,
      status: finalStatus,
      source: isInstructor ? "qr_instructor" : "qr_president",
      recordedById: req.user.id,
      recordedByName: req.user.fullName,
      recordedByRole: req.user.role,
      remarks: String(remarks || `Detected via QR pass by ${req.user.role === "president" ? "Department President" : req.user.fullName}`).trim(),
      verifiedByInstructor: isInstructor
    };
    db.attendance.unshift(record);
    logAudit(db, req.user, "QR_SCAN_RECORDED", `Detected ${student.id} (${student.fullName}) in ${course.code} as ${finalStatus}.`);
    saveDb(db);
    res.status(201).json({ record, student: sanitizeUser(student), updated: false });
  });
  app.post("/api/attendance/batch", requireRoles("instructor", "admin"), (req, res) => {
    const { courseId, date, topic, notes, entries } = req.body ?? {};
    if (!courseId || !date || !Array.isArray(entries) || entries.length === 0) {
      res.status(400).json({ error: "Course, date, and at least one student attendance entry are required." });
      return;
    }
    const db = loadDb();
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) {
      res.status(404).json({ error: "Course not found." });
      return;
    }
    const submissionId = `sub-${crypto2.randomUUID().slice(0, 8)}`;
    const nowTime = (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
    let presentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let absentCount = 0;
    for (const entry of entries) {
      const student = db.users.find((u) => u.id === entry.studentId);
      if (!student) continue;
      const st = ["present", "late", "excused", "absent"].includes(entry.status) ? entry.status : "absent";
      if (st === "present") presentCount++;
      else if (st === "late") lateCount++;
      else if (st === "excused") excusedCount++;
      else absentCount++;
      const existing = db.attendance.find(
        (r) => r.studentId === student.id && r.courseId === course.id && r.date === date
      );
      if (existing) {
        existing.status = st;
        existing.remarks = String(entry.remarks ?? existing.remarks ?? "").trim();
        existing.verifiedByInstructor = true;
        existing.submissionBatchId = submissionId;
      } else {
        db.attendance.unshift({
          id: `att-${crypto2.randomUUID().slice(0, 8)}`,
          studentId: student.id,
          studentName: student.fullName,
          yearSection: student.yearSection,
          courseId: course.id,
          courseCode: course.code,
          date: String(date),
          timeLogged: nowTime,
          status: st,
          source: "manual_instructor",
          recordedById: req.user.id,
          recordedByName: req.user.fullName,
          recordedByRole: req.user.role,
          remarks: String(entry.remarks ?? "").trim(),
          verifiedByInstructor: true,
          submissionBatchId: submissionId
        });
      }
    }
    const submission = {
      id: submissionId,
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      section: course.section,
      date: String(date),
      topic: String(topic || `${course.code} Regular Class Session`).trim(),
      submittedById: req.user.id,
      submittedByName: req.user.fullName,
      submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
      presentCount,
      lateCount,
      excusedCount,
      absentCount,
      totalStudents: presentCount + lateCount + excusedCount + absentCount,
      notes: String(notes ?? "").trim()
    };
    db.submissions.unshift(submission);
    logAudit(
      db,
      req.user,
      "ATTENDANCE_SUBMITTED",
      `Submitted ${course.code} (${date}): ${presentCount} present, ${lateCount} late, ${excusedCount} excused, ${absentCount} absent.`
    );
    saveDb(db);
    res.status(201).json({ submission });
  });
  app.patch("/api/attendance/:id", requireRoles("president", "instructor", "admin"), (req, res) => {
    const db = loadDb();
    const record = db.attendance.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: "Attendance record not found." });
      return;
    }
    const { status, remarks, verifiedByInstructor } = req.body ?? {};
    if (status && ["present", "late", "excused", "absent"].includes(status)) {
      record.status = status;
    }
    if (typeof remarks === "string") {
      record.remarks = remarks.trim();
    }
    if (typeof verifiedByInstructor === "boolean" && (req.user.role === "instructor" || req.user.role === "admin")) {
      record.verifiedByInstructor = verifiedByInstructor;
    }
    logAudit(db, req.user, "ATTENDANCE_UPDATED", `Updated ${record.studentId} in ${record.courseCode} (${record.date}) to ${record.status}.`);
    saveDb(db);
    res.json({ record });
  });
  app.delete("/api/attendance/:id", requireRoles("president", "instructor", "admin"), (req, res) => {
    const db = loadDb();
    const idx = db.attendance.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Attendance record not found." });
      return;
    }
    const [removed] = db.attendance.splice(idx, 1);
    logAudit(db, req.user, "ATTENDANCE_DELETED", `Removed record for ${removed.studentId} in ${removed.courseCode} (${removed.date}).`);
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/submissions", requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ submissions: db.submissions });
  });
  app.get("/api/qr-sessions", requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ sessions: db.qrSessions });
  });
  app.post("/api/qr-sessions", requireRoles("instructor", "admin"), (req, res) => {
    const { courseId, date, topic, durationMinutes } = req.body ?? {};
    const db = loadDb();
    const course = db.courses.find((c) => c.id === courseId) || db.courses[0];
    const mins = Math.max(5, Math.min(240, Number(durationMinutes) || 60));
    const code = `CL-${course.code}-${crypto2.randomInt(1e3, 9999)}`;
    const session = {
      id: `qrs-${crypto2.randomUUID().slice(0, 8)}`,
      courseId: course.id,
      courseCode: course.code,
      section: course.section,
      date: String(date || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)),
      topic: String(topic || `${course.code} Optional QR Check-In`).trim(),
      sessionCode: code,
      createdById: req.user.id,
      createdByName: req.user.fullName,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      expiresAt: new Date(Date.now() + mins * 6e4).toISOString(),
      active: true,
      attendeeIds: []
    };
    db.qrSessions.unshift(session);
    logAudit(db, req.user, "QR_SESSION_OPENED", `Opened optional QR session ${code} for ${course.code}.`);
    saveDb(db);
    res.status(201).json({ session });
  });
  app.patch("/api/qr-sessions/:id/close", requireRoles("instructor", "admin"), (req, res) => {
    const db = loadDb();
    const session = db.qrSessions.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: "QR session not found." });
      return;
    }
    session.active = false;
    logAudit(db, req.user, "QR_SESSION_CLOSED", `Closed optional QR session ${session.sessionCode}.`);
    saveDb(db);
    res.json({ session });
  });
  app.post("/api/qr-sessions/checkin", requireRoles("student", "president"), (req, res) => {
    const { sessionCode } = req.body ?? {};
    const cleanCode = String(sessionCode ?? "").trim().toUpperCase();
    const db = loadDb();
    const session = db.qrSessions.find((s) => s.sessionCode.toUpperCase() === cleanCode);
    if (!session || !session.active) {
      res.status(404).json({ error: "No active QR session matched that code." });
      return;
    }
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      session.active = false;
      saveDb(db);
      res.status(400).json({ error: "This optional QR session has expired." });
      return;
    }
    if (!session.attendeeIds.includes(req.user.id)) {
      session.attendeeIds.push(req.user.id);
    }
    const existing = db.attendance.find(
      (r) => r.studentId === req.user.id && r.courseId === session.courseId && r.date === session.date
    );
    const timeLogged = (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
    if (existing) {
      existing.status = "present";
      existing.timeLogged = timeLogged;
      existing.remarks = `Checked in via optional session ${session.sessionCode}`;
    } else {
      db.attendance.unshift({
        id: `att-${crypto2.randomUUID().slice(0, 8)}`,
        studentId: req.user.id,
        studentName: req.user.fullName,
        yearSection: req.user.yearSection,
        courseId: session.courseId,
        courseCode: session.courseCode,
        date: session.date,
        timeLogged,
        status: "present",
        source: "self_qr_session",
        recordedById: req.user.id,
        recordedByName: req.user.fullName,
        recordedByRole: req.user.role,
        remarks: `Checked in via optional session ${session.sessionCode}`,
        verifiedByInstructor: false
      });
    }
    logAudit(db, req.user, "SELF_QR_CHECKIN", `Checked in to ${session.courseCode} via optional session ${session.sessionCode}.`);
    saveDb(db);
    res.json({ ok: true, session });
  });
  app.get("/api/books", (_req, res) => {
    const db = loadDb();
    res.json({ categories: BOOK_CATEGORIES, books: db.books });
  });
  app.post("/api/books", requireRoles("instructor", "admin"), (req, res) => {
    const { title, author, category, edition, year, isbn, pages, callNumber, availability, copiesTotal, synopsis, courseRelevance } = req.body ?? {};
    if (!title || !author || !category) {
      res.status(400).json({ error: "Title, author, and category are required." });
      return;
    }
    const db = loadDb();
    const book = {
      id: `bk-${crypto2.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      author: String(author).trim(),
      category: String(category).trim(),
      edition: String(edition || "1st Edition").trim(),
      year: Number(year) || 2026,
      isbn: String(isbn || "978-0-000-00000-0").trim(),
      pages: Number(pages) || 280,
      callNumber: String(callNumber || "QA76 .C26").trim(),
      availability: ["Available", "Digital Copy", "Reference Only"].includes(availability) ? availability : "Available",
      copiesTotal: Math.max(1, Number(copiesTotal) || 4),
      copiesBorrowed: 0,
      synopsis: String(synopsis || "Departmental reference volume added to the CampusLedger library.").trim(),
      chapters: ["1. Core Foundations", "2. Applied Concepts & Labs", "3. Case Studies & Review"],
      keyTakeaways: ["Aligns with departmental coursework and IT213 learning objectives."],
      courseRelevance: String(courseRelevance || "Department of Information Technology Reference").trim()
    };
    db.books.unshift(book);
    logAudit(db, req.user, "BOOK_ADDED", `Added "${book.title}" to ${book.category}.`);
    saveDb(db);
    res.status(201).json({ book });
  });
  app.delete("/api/books/:id", requireRoles("instructor", "admin"), (req, res) => {
    const db = loadDb();
    const idx = db.books.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Book not found." });
      return;
    }
    const [removed] = db.books.splice(idx, 1);
    db.users.forEach((u) => {
      u.borrowedBookIds = u.borrowedBookIds.filter((id) => id !== removed.id);
      u.bookmarkedBookIds = u.bookmarkedBookIds.filter((id) => id !== removed.id);
    });
    logAudit(db, req.user, "BOOK_REMOVED", `Removed "${removed.title}" from library.`);
    saveDb(db);
    res.json({ ok: true });
  });
  app.post("/api/books/:id/borrow", requireAuth, (req, res) => {
    const db = loadDb();
    const book = db.books.find((b) => b.id === req.params.id);
    const user = db.users.find((u) => u.id === req.user.id);
    if (!book || !user) {
      res.status(404).json({ error: "Book or user not found." });
      return;
    }
    if (book.availability === "Reference Only") {
      res.status(400).json({ error: "This volume is Reference Only and must remain in the library." });
      return;
    }
    if (user.borrowedBookIds.includes(book.id)) {
      res.status(400).json({ error: "You already have this book checked out." });
      return;
    }
    if (book.copiesBorrowed >= book.copiesTotal) {
      res.status(400).json({ error: "No copies are currently available." });
      return;
    }
    book.copiesBorrowed += 1;
    user.borrowedBookIds.push(book.id);
    logAudit(db, user, "BOOK_BORROWED", `Borrowed "${book.title}".`);
    saveDb(db);
    res.json({ book, user: user.role === "admin" ? user : sanitizeUser(user) });
  });
  app.post("/api/books/:id/return", requireAuth, (req, res) => {
    const db = loadDb();
    const book = db.books.find((b) => b.id === req.params.id);
    const user = db.users.find((u) => u.id === req.user.id);
    if (!book || !user) {
      res.status(404).json({ error: "Book or user not found." });
      return;
    }
    if (!user.borrowedBookIds.includes(book.id)) {
      res.status(400).json({ error: "This book is not in your borrowed list." });
      return;
    }
    book.copiesBorrowed = Math.max(0, book.copiesBorrowed - 1);
    user.borrowedBookIds = user.borrowedBookIds.filter((id) => id !== book.id);
    logAudit(db, user, "BOOK_RETURNED", `Returned "${book.title}".`);
    saveDb(db);
    res.json({ book, user: user.role === "admin" ? user : sanitizeUser(user) });
  });
  app.post("/api/books/:id/bookmark", requireAuth, (req, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    if (user.bookmarkedBookIds.includes(req.params.id)) {
      user.bookmarkedBookIds = user.bookmarkedBookIds.filter((id) => id !== req.params.id);
    } else {
      user.bookmarkedBookIds.push(req.params.id);
    }
    saveDb(db);
    res.json({ user: user.role === "admin" ? user : sanitizeUser(user) });
  });
  app.get("/api/announcements", requireAuth, (_req, res) => {
    const db = loadDb();
    res.json({ announcements: db.announcements });
  });
  app.post("/api/announcements", requireRoles("instructor", "president", "admin"), (req, res) => {
    const { title, body, courseCode, category } = req.body ?? {};
    if (!title || !body) {
      res.status(400).json({ error: "Title and message are required." });
      return;
    }
    const db = loadDb();
    const ann = {
      id: `ann-${crypto2.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      body: String(body).trim(),
      courseCode: String(courseCode || "ALL").trim().toUpperCase(),
      authorId: req.user.id,
      authorName: req.user.fullName,
      authorRole: req.user.role,
      category: ["Notice", "Submission", "Reading", "Schedule"].includes(category) ? category : "Notice",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.announcements.unshift(ann);
    logAudit(db, req.user, "ANNOUNCEMENT_POSTED", `Posted "${ann.title}" (${ann.courseCode}).`);
    saveDb(db);
    res.status(201).json({ announcement: ann });
  });
  app.delete("/api/announcements/:id", requireRoles("instructor", "president", "admin"), (req, res) => {
    const db = loadDb();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Announcement not found." });
      return;
    }
    db.announcements.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });
  app.get("/api/admin/audit", requireRoles("admin"), (_req, res) => {
    const db = loadDb();
    res.json({ audit: db.audit });
  });
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path2.resolve(process.cwd(), "dist");
    if (fs2.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path2.join(distDir, "index.html"));
      });
    }
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CampusLedger server running on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start CampusLedger server:", err);
  process.exit(1);
});
