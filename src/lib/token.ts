// The access token on the home page. It is real: an ES256 signature over these claims, checked in tests/site.test.mjs.
// Each piece carries the number of the question it answers; 0 is the wrapping around the claims.
export const token: [question: number, text: string][] = [
  [0, 'eyJ0eXAiOiJhdCtqd3QiLCJhbGciOiJFUzI1NiJ9.'],
  [1, 'eyJpc3MiOiJodHRwczovL2xvZ2luLmV4YW1wbGUiLCJzdWIiOiJhbGljZSIs'],
  [2, 'ImNuZiI6eyJqa3QiOiI1NlB0UXFjVlBTRkd1b0padzBzVHJraGpySmJHU2VwRm0yajc2emRDdkhjIn0s'],
  [3, 'ImFjdCI6eyJzdWIiOiJjYWxlbmRhci1hZ2VudCJ9L'],
  [4, 'CJhdWQiOiJodHRwczovL2NhbGVuZGFyLmV4YW1wbGUiLCJzY29wZSI6ImNhbGVuZGFyLnJlYWQiL'],
  [5, 'CJleHAiOjE3OTg3NjE2MDAsImp0aSI6IjdmM2E5MWMyIn0'],
  [0, '.'],
  [2, 'DsbAg2J7Beu812fV6sfsXLSLMMZH1QyVjkeoi60wO-i_VywL-vhypm67M88Qrfoiu6k9x4fwZn7uESV5druNGQ'],
];

/** The same claims, decoded. */
export const claims = [
  ['"iss": "https://login.example"', '"sub": "alice"'],
  ['"cnf": { "jkt": "56PtQqcV…" }', 'signature: DsbAg2J7…'],
  ['"act": { "sub": "calendar-agent" }'],
  ['"aud": "https://calendar.example"', '"scope": "calendar.read"'],
  ['"exp": 1798761600', '"jti": "7f3a91c2"'],
];
