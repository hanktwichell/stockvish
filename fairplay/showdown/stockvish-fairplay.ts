/**
 * Stockvish Fair Play for a Pokémon Showdown server: sends finished battles to your Fair Play service.
 *
 * 1. Copy this file into server/chat-plugins/ of your Showdown server.
 * 2. Add to config/config.js:
 *      exports.stockvishfairplay = {url: 'http://localhost:4010', key: 'sfp_...'};
 * 3. Restart the server (or /hotpatch chat). As an administrator, type /fairplay to see that it works.
 *
 * This file is under the MIT licence, unlike the rest of Stockvish (AGPL), so using it changes nothing for your server.
 *
 * It sends only what spectators can see, only battles with open team sheets, and only VGC formats of Pokémon
 * Champions, the only ones the check was measured on. It never tells players anything and never acts on anybody.
 */
/*
 * SPDX-License-Identifier: MIT
 *
 * Copyright (c) 2026 The Stockvish authors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
 * Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import {createHash} from 'crypto';

interface Settings {url: string; key: string; formats?: string[]}
const settings = (): Settings | null => (Config as any).stockvishfairplay || null;
const FORMATS = /^gen9champions(regm\w)?vgc/;
const QUEUE_LIMIT = 500;
/** Seconds between tries when the service can't be reached: 5 s, 30 s, 3 min, 15 min, 1 h, 6 h. */
const WAITS = [5, 30, 180, 900, 3600, 21600];

interface Item {body: string; tries: number}
const state = {sent: 0, known: 0, refused: 0, dropped: 0, waiting: 0, last: 'nothing sent yet'};
const queue: Item[] = [];
const timers = new Set<NodeJS.Timeout>();
let sending = false;

async function pump() {
	if (sending) return;
	sending = true;
	try {
		for (let item = queue.shift(); item; item = queue.shift()) await send(item);
	} finally {
		sending = false;
	}
}
async function send(item: Item) {
	const s = settings();
	if (!s) return;
	try {
		const res = await fetch(`${s.url.replace(/\/$/, '')}/api/v1/battles`, {
			method: 'POST', body: item.body, signal: AbortSignal.timeout(20000),
			headers: {'content-type': 'application/json', authorization: `Bearer ${s.key}`},
		});
		const said: any = await res.json().catch(() => ({}));
		if (res.ok) {
			if (said.state === 'known') state.known++; else state.sent++;
			state.last = `${new Date().toISOString().slice(0, 16)} UTC: ${said.state}${said.why ? ` (${said.why})` : ''}`;
			return;
		}
		state.last = `the service refused it: ${said.error || res.status}`;
		// A battle it can't read stays unreadable; a wrong key or trouble on its side can be put right.
		if ([400, 413, 415].includes(res.status)) { state.refused++; return; }
	} catch (e: any) {
		state.last = `could not reach ${s.url}: ${e.cause?.code || e.message}`;
	}
	if (item.tries >= WAITS.length) { state.dropped++; return; }
	const timer = setTimeout(() => {
		timers.delete(timer); state.waiting--;
		queue.push(item); void pump();
	}, WAITS[item.tries++] * 1000);
	timers.add(timer); state.waiting++;
}

export const handlers: Chat.Handlers = {
	onBattleEnd(battle) {
		const s = settings(), room = battle.room;
		if (!s?.url || !s.key || !room) return;
		const format = toID(battle.format);
		if (!(s.formats ? s.formats.map(toID).includes(format) : FORMATS.test(format))) return;
		// The last lines (who won) reach the room's log right after this.
		setTimeout(() => {
			// 0: the spectators' log, without anything only one player could see.
			const log = room.getLog(0);
			if (!log.includes('\n|showteam|')) return;
			if (queue.length + state.waiting >= QUEUE_LIMIT) { state.dropped++; return; }
			const parent: any = room.parent, match = parent?.bestOf || parent?.game;
			// Room names start again when a server is reset, so the battle itself is part of the id.
			const id = `${room.roomid}-${createHash('sha256').update(log).digest('hex').slice(0, 8)}`;
			queue.push({tries: 0, body: JSON.stringify({
				id, log, format, match: match ? parent.roomid : undefined, last: match ? match.winner !== undefined || undefined : undefined,
			})});
			void pump();
		}, 2000);
	},
};

export const commands: Chat.ChatCommands = {
	fairplay(target, room, user) {
		this.checkCan('lockdown');
		const s = settings();
		if (!s?.url || !s.key) return this.errorReply(`Fair Play isn't set up: add exports.stockvishfairplay = {url, key} to config/config.js.`);
		this.sendReply(`Fair Play sends to ${s.url}. Sent: ${state.sent}. Known already: ${state.known}. Waiting: ${queue.length + state.waiting}. Refused: ${state.refused}. Given up: ${state.dropped}. Last: ${state.last}.`);
	},
	fairplayhelp: [`/fairplay - Shows whether finished battles reach the Fair Play service. Requires: ~`],
};

export function destroy() {
	for (const t of timers) clearTimeout(t);
	timers.clear();
}
