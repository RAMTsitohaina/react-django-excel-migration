# 🚀 Data Migration Tool (Excel/CSV vers PostgreSQL)

## 📖 Description du Projet

Cette application est un outil de migration de données construit avec **Django** (Backend) et une interface utilisateur en **ReactJS** (Frontend).

Son objectif principal est de faciliter la migration de colonnes de données à partir de fichiers **Excel (.xlsx, .xls)** ou **CSV** vers une base de données **PostgreSQL**.

### Fonctionnalités Clés du Backend (Django)

[cite_start]Le cœur de l'application est géré par un service de traitement de données et des API REST[cite: 32]:
* [cite_start]**Upload de Fichier et Démarrage de Job**: Les utilisateurs peuvent télécharger un fichier et spécifier un nom de table cible via une API[cite: 32, 34].
* [cite_start]**Traitement en Arrière-plan**: Le processus de migration est exécuté dans un **thread d'arrière-plan** pour ne pas bloquer l'interface utilisateur[cite: 32].
* **Nettoyage et Inférence de Schéma**:
    * [cite_start]Nettoyage automatique des noms de colonnes pour les rendre compatibles avec PostgreSQL[cite: 31].
    * [cite_start]Déduction des types de données pour chaque colonne (ex: `INTEGER`, `DOUBLE PRECISION`, `VARCHAR`, `TIMESTAMP`, `TEXT`) à l'aide de Pandas et SQLAlchemy[cite: 31].
* [cite_start]**Création de Table**: Crée la table dans la base de données (et la supprime si elle existe déjà pour assurer un état propre)[cite: 31].
* [cite_start]**Insertion par Batch**: Insère les données par lots pour optimiser les performances[cite: 31].
* [cite_start]**Suivi de la Migration**: L'état et la progression du travail (`pending`, `processing`, `completed`, `failed`) sont suivis dans la base de données via le modèle `MigrationJob`[cite: 35].

---

## ⚙️ Comment Lancer l'Application

Pour lancer l'application, vous devez configurer à la fois le backend (Django) et le frontend (ReactJS), ainsi que la base de données PostgreSQL.

### Prérequis

* **Python** (avec `pip`)
* **Node.js** et **npm** (ou `yarn`)
* **PostgreSQL** (Serveur de base de données en cours d'exécution)

### 1. Configuration du Backend (Django)

Le backend gère la logique de migration et l'API.

#### A. Base de Données

Assurez-vous que votre instance PostgreSQL est accessible. [cite_start]Les informations de connexion suivantes sont utilisées[cite: 33]:

| Variable | Valeur par Défaut |
| :--- | :--- |
| **Nom de la BD** (`DB_NAME`) | [cite_start]`excel_migration` [cite: 33] |
| **Utilisateur** (`DB_USER`) | [cite_start]`test_tsitohaina` [cite: 33] |
| **Mot de Passe** (`DB_PWD`) | [cite_start]`123456` [cite: 33] |
| **Hôte** (`DB_HOST`) | `localhost` [cite: 33] |
| **Port** (`DB_PORT`) | [cite_start]`5432` [cite: 33] |

Vous devez créer la base de données nommée `excel_migration` et vous assurer que l'utilisateur `test_tsitohaina` peut s'y connecter.

#### B. Variables d'Environnement

[cite_start]Créez un fichier **`.env`** à la racine de votre dossier backend avec la configuration de la base de données et les hôtes autorisés[cite: 33]:

```env
DB_USER=test_tsitohaina
DB_PWD=123456
DB_NAME=excel_migration
ALLOWED_HOST=localhost:3000,127.0.0.1:3000,127.0.0.1:8000, 127.0.0.1,localhost
DB_PORT=5432
DB_HOST=localhost
```

#### C. Installation et Exécution

Installer les dépendances Python:
```
pip install -r requirements.txt
```

Appliquer les migrations de la base de données:
```
python manage.py makemigrations api
python manage.py migrate
```

Démarrer le serveur Django:
```
python manage.py runserver
```

Le serveur API sera accessible à http://localhost:8000.

### 2. Configuration du Frontend (ReactJS)

Le frontend est l'interface utilisateur pour interagir avec l'API.

#### A. Variables d'Environnement

Créez un fichier .env à la racine de votre dossier frontend pour pointer vers le backend:

```
VITE_API_URL=http://localhost:8000/api
VITE_APP_NAME=Data Migration Tool
```

#### B. Installation et Exécution

Installer les dépendances Node.js (Assumant l'utilisation de npm):
```
npm install
# ou yarn install
```

Démarrer le serveur de développement React:
```
npm run dev
# ou yarn dev
```

L'application sera probablement accessible sur http://localhost:3000.