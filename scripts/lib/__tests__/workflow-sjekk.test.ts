import { describe, it, expect } from 'vitest';
import { manglerPermissions, ufestedeActions } from '../workflow-sjekk.js';

const SHA = 'd23441a48e516b6c34aea4fa41551a30e30af803';

describe('manglerPermissions', () => {
	it('krever permissions på øverste nivå', () => {
		expect(manglerPermissions('on: push\njobs:\n  a:\n    permissions:\n      contents: read\n')).toBe(true);
		expect(manglerPermissions('on: push\npermissions:\n  contents: read\n')).toBe(false);
	});
});

describe('ufestedeActions', () => {
	it.each(['actions/checkout@v6', 'actions/checkout@main', 'actions/checkout@d23441a', 'actions/checkout'])(
		'fanger %s',
		(ref) => {
			expect(ufestedeActions(`    steps:\n      - uses: ${ref}\n`)).toEqual([ref]);
			expect(ufestedeActions(`      - name: x\n        uses: "${ref}"\n`)).toEqual([ref]);
		}
	);

	it('lar full SHA og lokale actions være i fred', () => {
		expect(ufestedeActions(`- uses: actions/checkout@${SHA} # v6.1.0\n- uses: ./.github/actions/x\n`)).toEqual([]);
	});
});
