# Target System

This is the setup of a system that our attack will be targetting.

### Running

Execute the following command when in the ~/target directory.

`docker compose up`

### Dependencies

Docker needs to be installed and running on the system.

### Configuration

Set up `.env` with passwords. Default exposed port of the network is `3000`, it can be modified in `~/docker-compose.yaml`.

### Internal Network Architecture

Two containers are spawned. `10.10.1.10` contains the application. `10.10.1.20` contains the applications database. External clients can connect to the apps container via port `3000`.
