// A small, non-evaluating parser for the JS object literals used in
// Pokémon Showdown's data files. It never executes the source: it tokenizes
// the text and builds plain values. Function-valued properties (methods,
// arrow functions, `function` expressions) are skipped by bracket matching.

export function parseExportedObject(src, exportName) {
	const marker = new RegExp(`export const ${exportName}\\b[^=]*=\\s*`);
	const m = marker.exec(src);
	if (!m) throw new Error(`export ${exportName} not found`);
	const p = new Parser(src, m.index + m[0].length);
	return p.parseValue();
}

class Parser {
	constructor(src, pos) {
		this.s = src;
		this.i = pos;
	}

	error(msg) {
		const line = this.s.slice(0, this.i).split('\n').length;
		throw new Error(`${msg} at line ${line}: ${JSON.stringify(this.s.slice(this.i, this.i + 40))}`);
	}

	ws() {
		const s = this.s;
		for (;;) {
			const c = s[this.i];
			if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
				this.i++;
			} else if (c === '/' && s[this.i + 1] === '/') {
				while (this.i < s.length && s[this.i] !== '\n') this.i++;
			} else if (c === '/' && s[this.i + 1] === '*') {
				const end = s.indexOf('*/', this.i + 2);
				this.i = end < 0 ? s.length : end + 2;
			} else {
				return;
			}
		}
	}

	parseValue() {
		this.ws();
		const c = this.s[this.i];
		if (c === '{') return this.parseObject();
		if (c === '[') return this.parseArray();
		if (c === '"' || c === "'" || c === '`') return this.parseString();
		if (c === '-' || c === '.' || (c >= '0' && c <= '9')) return this.parseNumber();
		const id = this.peekIdent();
		if (id === 'true') { this.i += 4; return true; }
		if (id === 'false') { this.i += 5; return false; }
		if (id === 'null') { this.i += 4; return null; }
		if (id === 'undefined') { this.i += 9; return undefined; }
		// Anything else (function expressions, identifiers, calls) is opaque.
		this.skipExpression();
		return SKIPPED;
	}

	peekIdent() {
		const m = /^[A-Za-z_$][\w$]*/.exec(this.s.slice(this.i, this.i + 64));
		return m ? m[0] : null;
	}

	parseNumber() {
		const m = /^-?(?:\d[\d_]*)?(?:\.\d+)?(?:e[+-]?\d+)?/i.exec(this.s.slice(this.i, this.i + 40));
		if (!m || !m[0]) this.error('bad number');
		this.i += m[0].length;
		return Number(m[0].replace(/_/g, ''));
	}

	parseString() {
		const q = this.s[this.i++];
		let out = '';
		for (;;) {
			const c = this.s[this.i++];
			if (c === undefined) this.error('unterminated string');
			if (c === q) return out;
			if (c === '\\') {
				const n = this.s[this.i++];
				if (n === 'n') out += '\n';
				else if (n === 't') out += '\t';
				else if (n === 'u') {
					out += String.fromCharCode(parseInt(this.s.slice(this.i, this.i + 4), 16));
					this.i += 4;
				} else out += n;
			} else {
				out += c;
			}
		}
	}

	parseArray() {
		this.i++; // [
		const arr = [];
		for (;;) {
			this.ws();
			if (this.s[this.i] === ']') { this.i++; return arr; }
			const v = this.parseValue();
			if (v !== SKIPPED) arr.push(v);
			this.ws();
			if (this.s[this.i] === ',') this.i++;
		}
	}

	parseKey() {
		this.ws();
		const c = this.s[this.i];
		if (c === '"' || c === "'") return this.parseString();
		if (c === '[') this.error('computed keys unsupported');
		const id = /^[\w$]+/.exec(this.s.slice(this.i, this.i + 128));
		if (!id) this.error('bad key');
		this.i += id[0].length;
		return id[0];
	}

	parseObject() {
		this.i++; // {
		const obj = {};
		for (;;) {
			this.ws();
			if (this.s[this.i] === '}') { this.i++; return obj; }
			if (this.s.startsWith('...', this.i)) { this.i += 3; this.skipExpression(); }
			else {
				// `async`/`get` modifiers on methods
				let key = this.parseKey();
				this.ws();
				if ((key === 'async' || key === 'get' || key === 'set') && /[\w$'"]/.test(this.s[this.i])) {
					key = this.parseKey();
					this.ws();
				}
				const c = this.s[this.i];
				if (c === ':') {
					this.i++;
					const v = this.parseValue();
					if (v !== SKIPPED) obj[key] = v;
				} else if (c === '(') {
					// method shorthand: name(args) { body }
					this.skipBalanced('(', ')');
					this.ws();
					if (this.s[this.i] === ':') { this.i++; this.skipTypeAnnotation(); }
					this.ws();
					this.skipBalanced('{', '}');
				} else if (c === ',' || c === '}') {
					// shorthand property `{foo}` – opaque reference
				} else {
					this.error('unexpected token in object');
				}
			}
			this.ws();
			if (this.s[this.i] === ',') this.i++;
		}
	}

	skipTypeAnnotation() {
		// skip until the `{` that opens the method body, honoring nesting
		let depth = 0;
		while (this.i < this.s.length) {
			const c = this.s[this.i];
			if ((c === '{') && depth === 0) return;
			if (c === '(' || c === '<' || c === '[') depth++;
			if (c === ')' || c === '>' || c === ']') depth--;
			this.i++;
		}
	}

	skipBalanced(open, close) {
		if (this.s[this.i] !== open) this.error(`expected ${open}`);
		let depth = 0;
		while (this.i < this.s.length) {
			const c = this.s[this.i];
			if (c === '"' || c === "'" || c === '`') { this.parseString(); continue; }
			if (c === '/' && (this.s[this.i + 1] === '/' || this.s[this.i + 1] === '*')) { this.ws(); continue; }
			if (c === '(' || c === '{' || c === '[') depth++;
			else if (c === ')' || c === '}' || c === ']') {
				depth--;
				if (depth === 0) { this.i++; return; }
			}
			this.i++;
		}
		this.error('unbalanced');
	}

	// Skip an arbitrary expression up to the next top-level `,` or closing bracket.
	skipExpression() {
		let depth = 0;
		while (this.i < this.s.length) {
			const c = this.s[this.i];
			if (c === '"' || c === "'" || c === '`') { this.parseString(); continue; }
			if (c === '/' && (this.s[this.i + 1] === '/' || this.s[this.i + 1] === '*')) { this.ws(); continue; }
			if (c === '(' || c === '{' || c === '[') depth++;
			else if (c === ')' || c === '}' || c === ']') {
				if (depth === 0) return;
				depth--;
			} else if (c === ',' && depth === 0) return;
			this.i++;
		}
	}
}

const SKIPPED = Symbol('skipped');
