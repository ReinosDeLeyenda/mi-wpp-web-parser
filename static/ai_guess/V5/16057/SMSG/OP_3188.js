window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3188", {
  opcode: "OP_3188",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const fl = readU32(bytes, 0);
  const cnt = readU32(bytes, 4);
  const spells = new Array();
  for (let i = 0; i < Math.min(cnt, 12) && 8 + (i + 1) * 4 <= bytes.length; i++) {
    spells.push(readU32(bytes, 8 + i * 4));
  }
  return [["Initial Flag", `${fl}`], ["Known Spells Count", `${cnt}`], ["First Spells", spells.join(", ") || "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SEND_KNOWN_SPELLS [3188 / 0x0C74] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});