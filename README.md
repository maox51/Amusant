# Amusant - Automated Registry & Audit System

Amusant is an innovative, enterprise-grade web application designed to automate and audit the data collection process from electronic gaming machine counters. By integrating Artificial Intelligence (AI) for advanced visual data extraction, the system eliminates manual entry errors, accelerates daily operations, and ensures flawless audit trails for casino room compliance.

## 🚀 Overview & Technical Flow

The system operates under a secure, structured workflow designed for auditors and administrators:
1. **Authentication & Role Detection:** Users log in securely; the system dynamically identifies their role and granular permissions.
2. **Room & Asset Selection:** Auditors select their assigned gaming room (Sala) and filter or select assets by machine type (e.g., Slots, Poker).
3. **AI-Powered Data Extraction:** The auditor captures or uploads photos of the physical counters. The backend interfaces with the OpenAI API using structured vision models to extract critical numeric values (`Coin In`, `Coin Out`, `Jackpot`).
4. **Verification & Audit Persistence:** Data is reviewed by the auditor, stored immutably in a relational database for auditing, and immediately formatted for thermal receipt printing.
5. **Extensible API Layer:** Serves a robust REST API allowing seamless data consumption by external ecosystem platforms or native mobile applications.

---

## 🛠️ Tech Stack

* **Backend Framework:** Django / Django REST Framework (DRF)
* **Database:** PostgreSQL (Robust, ACID-compliant relational data and JSONB storage)
* **AI Engine:** OpenAI API (GPT-4o / Vision models with Structured Outputs)
* **Containerization & Deployment:** Docker & Docker Compose
* **Architecture:** RESTful API with Token-based Authentication (JWT)

---


