/** Rene sjekker av workflow-filene, brukt av sikkerhetssjekk.ts. */

export function manglerPermissions(yaml: string): boolean {
	return !/^permissions:/m.test(yaml);
}

/** `uses:`-linjene som ikke er festet til en full commit-SHA. Lokale actions teller ikke. */
export function ufestedeActions(yaml: string): string[] {
	return [...yaml.matchAll(/^\s*(?:-\s+)?uses:\s*["']?([^\s"'#]+)/gm)]
		.map((m) => m[1])
		.filter((ref) => !ref.startsWith('./') && !/@[0-9a-f]{40}$/.test(ref));
}
