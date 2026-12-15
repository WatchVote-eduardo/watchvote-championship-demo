"""Standalone demo server. Never connects to or writes to WatchVote."""
import argparse
import functools
import json
import os
from pathlib import Path
import re
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
BASE = {5007: {'yes': 26, 'no': 18}, 4882: {'yes': 28, 'no': 25},
        4880: {'yes': 34, 'no': 35}, 4878: {'yes': 57, 'no': 18}}
REASONS = {'Design & dial', 'Craftsmanship', 'Movement', 'Heritage', 'Wearability', 'Collection fit'}
EXPERIENCES = {'I own it', "I've tried it on", 'Neither'}


class Store:
    def __init__(self, path):
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.execute('CREATE TABLE IF NOT EXISTS votes (voter TEXT NOT NULL, watch INTEGER NOT NULL, choice TEXT NOT NULL, reasons TEXT NOT NULL, experience TEXT NOT NULL, PRIMARY KEY(voter, watch))')

    def connect(self):
        return sqlite3.connect(self.path, timeout=15)

    def snapshot(self, voter):
        counts = {str(k): dict(v) for k, v in BASE.items()}
        votes = {}
        with self.connect() as db:
            for watch, choice, count in db.execute('SELECT watch, choice, COUNT(*) FROM votes GROUP BY watch, choice'):
                counts[str(watch)][choice] += count
            for watch, choice, reasons, experience in db.execute('SELECT watch, choice, reasons, experience FROM votes WHERE voter = ?', (voter,)):
                votes[str(watch)] = {'choice': choice, 'reasons': json.loads(reasons), 'experience': experience}
        return {'counts': counts, 'votes': votes}

    def submit(self, voter, payload):
        watch, choice = payload.get('id'), payload.get('choice')
        reasons, experience = payload.get('reasons'), payload.get('experience')
        if type(watch) is not int or watch not in BASE or choice not in ('yes', 'no'):
            raise ValueError('Choose a valid watch and YES or NO.')
        if not isinstance(reasons, list) or not reasons or len(reasons) > len(REASONS) or any(not isinstance(r, str) or r not in REASONS for r in reasons):
            raise ValueError('Select at least one valid reason.')
        if not isinstance(experience, str) or experience not in EXPERIENCES:
            raise ValueError('Tell us your experience with this timepiece.')
        with self.connect() as db:
            db.execute('INSERT INTO votes VALUES (?, ?, ?, ?, ?) ON CONFLICT(voter, watch) DO UPDATE SET choice=excluded.choice, reasons=excluded.reasons, experience=excluded.experience',
                       (voter, watch, choice, json.dumps(list(dict.fromkeys(reasons))), experience))

    def reset(self, voter):
        with self.connect() as db:
            db.execute('DELETE FROM votes WHERE voter = ?', (voter,))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, store, **kwargs):
        self.store = store
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        self.send_header('Cache-Control', 'no-store' if self.path.startswith('/api/') else 'no-cache')
        super().end_headers()

    def reply(self, status, payload):
        content = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def api(self):
        voter = self.headers.get('X-Demo-Voter', '')
        if not re.fullmatch(r'[a-f0-9-]{36}', voter):
            return self.reply(400, {'error': 'Invalid demo voter.'})
        try:
            if self.command == 'POST':
                length = int(self.headers.get('Content-Length', '0'))
                if not 0 < length <= 4096:
                    return self.reply(413, {'error': 'Invalid vote size.'})
                payload = json.loads(self.rfile.read(length))
                if not isinstance(payload, dict):
                    raise ValueError('Invalid vote.')
                self.store.submit(voter, payload)
            elif self.command == 'DELETE':
                self.store.reset(voter)
            self.reply(200, self.store.snapshot(voter))
        except (ValueError, TypeError):
            self.reply(400, {'error': 'Please check your vote and try again.'})
        except sqlite3.Error:
            self.reply(503, {'error': 'Voting is temporarily unavailable. Please try again.'})

    def do_GET(self):
        if self.path == '/api/votes':
            return self.api()
        # Serve only public assets, never source code or database files.
        path = self.path.split('?', 1)[0]
        if path not in ('/', '/index.html', '/styles.css', '/reference.css', '/landing.css', '/app.mjs', '/landing.mjs', '/data.mjs', '/manifest.webmanifest') and not re.fullmatch(r'/assets/(?:reference/)?[\w.-]+\.(webp|png|svg|jpg|jpeg)', path):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        return self.api() if self.path == '/api/votes' else self.send_error(404)

    def do_DELETE(self):
        return self.api() if self.path == '/api/votes' else self.send_error(404)

    def do_HEAD(self):
        path = self.path.split('?', 1)[0]
        if path not in ('/', '/index.html', '/styles.css', '/reference.css', '/landing.css', '/app.mjs', '/landing.mjs', '/data.mjs', '/manifest.webmanifest') and not re.fullmatch(r'/assets/(?:reference/)?[\w.-]+\.(webp|png|svg|jpg|jpeg)', path):
            return self.send_error(404)
        return super().do_HEAD()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8793)
    parser.add_argument('--db', default=os.environ.get('WATCHVOTE_DEMO_DB', str(Path.home() / '.local/share/watchvote-friday-lineup/votes.sqlite3')))
    args = parser.parse_args()
    server = ThreadingHTTPServer(('0.0.0.0', args.port), functools.partial(Handler, store=Store(args.db)))
    print(f'Friday Lineup listening on {args.port}', flush=True)
    server.serve_forever()
