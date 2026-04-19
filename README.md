# 📞 CallCenter CRM — Asterisk + Zadarma VoIP Integration

> Production-grade call center CRM with self-hosted Asterisk PBX, outbound calling via Zadarma SIP trunk, automatic call recording, and a modern web dashboard.

![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Asterisk](https://img.shields.io/badge/Asterisk-20%2B-red?style=flat-square&logo=asterisk&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)

---

## 🎯 About

**CallCenter CRM** is a complete, self-hosted call center solution that lets small and medium businesses place outbound calls through a SIP provider (Zadarma, Twilio, etc.), record conversations automatically, and manage operators through a clean web dashboard.

Built while solving real-world problems: ISP-level SIP port blocking, NAT traversal for remote operators, one-way audio quality issues, and jitter buffer tuning. This repository is the result of that journey, hardened for production.

## ✨ Features

- 🔐 **Secure SIP trunk integration** — UDP + TLS + SRTP support, per-trunk ACL
- 📞 **Outbound calling** via Zadarma (easily swappable for any SIP provider)
- 🎙️ **Automatic call recording** — MixMonitor WAV files, organized by operator/date
- 👥 **Multi-operator support** — 1000–1010 pre-configured SIP extensions
- 🌐 **Web dashboard** — Next.js frontend, operator + admin roles, JWT auth
- 🔌 **AMI integration** — CRM originates calls, webhooks receive hangup events
- 🛡️ **Production security** — UFW firewall rules, Fail2ban for SIP brute-force, TLS for softphones
- 🎚️ **Audio quality tuning** — Adaptive jitter buffer, Opus codec (HD voice), VOLUME boost for weak microphones
- 🐳 **Fully Dockerized** — one `docker compose up` to deploy everything

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                  Operator (Browser + MicroSIP)                  │
│                                                                 │
│   ┌──────────────────────┐        ┌────────────────────────┐    │
│   │  Web CRM (Next.js)   │        │ Softphone (MicroSIP)   │    │
│   │  - Login / Dashboard │        │  - TLS 8443 / SRTP     │    │
│   │  - Click-to-call     │        │  - Opus 24 kHz         │    │
│   │  - Recordings player │        │                        │    │
│   └──────────┬───────────┘        └──────────┬─────────────┘    │
└──────────────┼───────────────────────────────┼─────────────────-┘
               │ HTTPS                         │ SIP + RTP
               │                               │
┌──────────────▼───────────────────────────────▼──────────────────┐
│                        VPS / Server                             │
│                                                                 │
│   ┌──────────────┐    ┌─────────────┐    ┌──────────────────┐   │
│   │ Nginx (proxy)│◀──▶│ Next.js     │    │ Asterisk 20      │   │
│   │ 4080 → FE/BE │    │ (frontend)  │    │ (Docker)         │   │
│   └──────────────┘    └─────────────┘    │  - PJSIP         │   │
│                              │           │  - Dialplan      │   │
│                       ┌──────▼──────┐    │  - MixMonitor    │   │
│                       │ NestJS      │◀──▶│  - AMI :5038     │   │
│                       │ (backend)   │    └────────┬─────────┘   │
│                       │  - JWT auth │             │             │
│                       │  - AMI      │             │             │
│                       └──────┬──────┘             │             │
│                              │                    │             │
│                       ┌──────▼──────┐             │             │
│                       │ PostgreSQL  │             │             │
│                       └─────────────┘             │             │
│                                                   │ UDP 5060    │
│                   UFW + Fail2ban                  │ (outbound)  │
└───────────────────────────────────────────────────┼─────────────┘
                                                    │
                                                    ▼
                                  ┌──────────────────────────────┐
                                  │ Zadarma SIP trunk            │
                                  │ (sip.zadarma.com)            │
                                  │ + your DID number            │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                                         PSTN / mobile network
                                         (customer phone)
```

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Telephony** | Asterisk 20 (PJSIP), chan_pjsip, MixMonitor, AMI |
| **Backend** | NestJS (TypeScript), TypeORM, JWT auth, WebSocket |
| **Frontend** | Next.js 14, React, TailwindCSS, axios, socket.io-client |
| **Database** | PostgreSQL 15 |
| **Proxy / TLS** | Nginx (reverse proxy) |
| **Container** | Docker + Docker Compose |
| **Security** | UFW firewall, Fail2ban (SIP brute-force protection) |
| **VoIP** | Zadarma SIP trunk, Opus + G.711 codecs, SRTP, TLS |
| **Softphone** | MicroSIP (Windows), Zoiper (cross-platform) |

## 🚀 Quick Start

### Prerequisites

- Linux VPS (Ubuntu 22.04 / 24.04 recommended)
- Docker + Docker Compose
- Public IP address or domain name
- A SIP trunk provider (Zadarma, Twilio, etc.)

### 1. Clone and configure

```bash
git clone https://github.com/ChorshanbiyevElbek/callcenter-crm.git
cd callcenter-crm

# Create environment file
cp .env.example .env
nano .env   # fill in passwords, JWT secret, SIP credentials
```

### 2. Configure Asterisk

- Edit `asterisk/pjsip.conf` — replace every `CHANGE_ME_*` and `YOUR_ZADARMA_*` placeholder with real values.
- Edit `asterisk/manager.conf` — set a strong AMI password matching `ASTERISK_PASSWORD` in `.env`.
- Edit `asterisk/extensions.conf` — replace `YOUR_OUTBOUND_CALLER_ID` with your DID/verified number.

### 3. Launch

```bash
docker compose up -d --build
```

Services will be available:

| Service | Port | Notes |
|---|---|---|
| Web CRM | `4080` | HTTP via Nginx |
| SIP UDP | `5060` | Standard SIP |
| SIP TLS | `5061` | Encrypted signaling |
| SIP TLS-alt | `8443` | Works around ISP blocks |
| RTP | `10000–20000/udp` | Audio streams |
| AMI | `127.0.0.1:5038` | Backend only |

### 4. Connect a softphone

Default pre-configured extensions: **1000 (admin), 1001–1010 (operators)**.

Example MicroSIP configuration:

```
SIP Server:     your-server:8443
Domain:         your-server:8443
Username:       1001
Password:       (value you set in pjsip.conf)
Transport:      TLS
Media:          Disabled encryption (or SRTP Optional)
```

### 5. Log in to the CRM

Default seeded users (change passwords after first login):

- `admin` / `admin123`
- `operator1` … `operator5` / `operator123`

## 📁 Project Structure

```
.
├── asterisk/               # Asterisk PBX configuration
│   ├── pjsip.conf          # SIP endpoints, trunk, ACL
│   ├── extensions.conf     # Dialplan (outbound, echo, recording)
│   ├── manager.conf        # AMI users
│   ├── rtp.conf            # RTP port range 10000–20000
│   └── logger.conf
├── backend/                # NestJS API server
│   ├── src/
│   │   ├── auth/           # JWT strategy, login, guards
│   │   ├── users/          # User entity + controller
│   │   ├── calls/          # Call history, originate
│   │   ├── recordings/     # WAV file serving
│   │   ├── asterisk/       # AMI client wrapper
│   │   └── webhooks/       # Hangup event handlers
│   └── Dockerfile
├── frontend/               # Next.js web app
│   ├── src/
│   │   ├── app/            # Pages (login, dashboard, admin)
│   │   ├── components/     # UI components
│   │   ├── contexts/       # Auth context
│   │   └── services/       # API client, socket client
│   └── Dockerfile
├── nginx-callcrm.conf      # Nginx reverse proxy
├── docker-compose.yml
└── scripts/                # deploy.sh, backup.sh, update.sh
```

## 🔧 Notable Implementation Details

### NAT traversal for remote operators

Softphones often sit behind home/office NAT. Asterisk is configured with `external_media_address` on every transport (UDP, TLS, TLS-alt) so SDP answers always carry the public IP:

```ini
[transport-tls-alt]
type=transport
protocol=tls
bind=0.0.0.0:8443
external_signaling_address=YOUR_PUBLIC_IP
external_media_address=YOUR_PUBLIC_IP
```

### Bypassing ISP port blocking

Many mobile/home ISPs silently drop SIP UDP/TCP on port 5060. We expose SIP-over-TLS on **port 8443** (same as HTTPS), which virtually no ISP blocks.

### Audio quality pipeline

After extensive real-world testing, the outbound dialplan applies:

```ini
exten => _X.,1,NoOp(Outbound)
 same => n,Set(JITTERBUFFER(adaptive)=default)       ; recovers packet loss
 same => n,Set(AUDIOHOOK_INHERIT(Volume)=yes)        ; propagate volume through bridge
 same => n,Set(VOLUME(RX)=2)                         ; compensate weak microphones
 same => n,Set(CALLERID(num)=YOUR_DID)
 same => n,MixMonitor(/var/recordings/${CALLFILE}.wav,b)
 same => n,Dial(PJSIP/${EXTEN}@zadarma,60,rTb)
```

Operator endpoints prefer **Opus 24 kHz** over G.711 for HD voice that survives packet loss.

### Fail2ban for SIP abuse

A jail at `/etc/fail2ban/jail.d/asterisk-pjsip.conf` parses Asterisk's `messages` log and firewalls attackers after 10 failed REGISTERs in 300 seconds. Zadarma's signaling IPs are on the `ignoreip` whitelist so they are never banned.

## 🧪 Testing Tips

- **Free echo test**: dial `9999` — Asterisk echoes audio back. Use this to verify mic/audio path **without** spending SIP credit.
- **Free internal call**: dial another operator extension (e.g., `1002` from `1001`). Also free.
- **Recording sanity check**: play the WAV files in `/opt/call_vps/recordings/` to see what actually reaches the SIP trunk.

## 🛡️ Security Checklist

- [ ] Change every `CHANGE_ME_*` placeholder in `pjsip.conf`, `manager.conf`, `.env`
- [ ] Use a strong `JWT_SECRET` (≥ 32 random characters)
- [ ] Restrict AMI to `127.0.0.1` and the Docker network only
- [ ] Lock down the Zadarma endpoint with `acl=zadarma-network`
- [ ] Enable Fail2ban for SSH and Asterisk
- [ ] Rotate softphone passwords regularly
- [ ] Enable SRTP (`media_encryption=sdes`) for encrypted RTP with the trunk

## 🗺️ Roadmap

- [ ] Inbound call handling + IVR
- [ ] WebRTC in-browser softphone (no MicroSIP required)
- [ ] Call queue + ring groups
- [ ] Real-time dashboard (active calls, operator status)
- [ ] Integration with external CRMs (HubSpot, Bitrix, Salesforce)
- [ ] Analytics (SLA, call volume, heatmaps)

## 📸 Screenshots

Screenshots will be added in `docs/screenshots/`. Contributions welcome!

## 🤝 Contributing

Issues and pull requests are welcome. If you hit an Asterisk / SIP trunk gotcha this README doesn't cover, open an issue — chances are good it's already been seen and solved.

## 📄 License

[MIT](LICENSE) — free for personal and commercial use.

## 🙋 Author

**Elbek Chorshanbiyev**
GitHub: [@ChorshanbiyevElbek](https://github.com/ChorshanbiyevElbek)

---

_Built with Asterisk, NestJS, Next.js, and a lot of packet capture._
