const fs = require('fs');
const path = 'src/generated/graphql.ts';
let s = fs.readFileSync(path, 'utf8');
// In GetPlayerTariffDocument we have selections:[{FragmentSpread}]}}  but need ] to close operation's selections
// So change }}]}}, to }}]}}],  (add ] before the last }})
const search = '"value":"PlayerTariffFields"}}]}},{"kind":"FragmentDefinition"';
const replace = '"value":"PlayerTariffFields"}}]}}]}},{"kind":"FragmentDefinition"';
const idx = s.indexOf('GetPlayerTariffDocument');
if (idx === -1) {
  console.log('GetPlayerTariffDocument not found');
  process.exit(1);
}
const chunk = s.substring(idx, idx + 800);
const localIdx = chunk.indexOf(search);
if (localIdx === -1) {
  console.log('Exact search not found in chunk. Chunk:', chunk.substring(0, 400));
  process.exit(1);
}
s = s.substring(0, idx + localIdx) + replace + s.substring(idx + localIdx + search.length);
fs.writeFileSync(path, s);
console.log('Fixed');
