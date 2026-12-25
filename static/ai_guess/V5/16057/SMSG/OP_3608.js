window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3608", {
  opcode: "OP_3608",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32, readPackedGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 18) return null;
  const fl = readU32(bytes, 0);
  const g = readPackedGuid(bytes, 4);
  const off = g ? g.offset : 8;
  const x = off + 12 <= bytes.length ? readF32(bytes, off).toFixed(3) : "?";
  const y = off + 12 <= bytes.length ? readF32(bytes, off + 4).toFixed(3) : "?";
  const z = off + 12 <= bytes.length ? readF32(bytes, off + 8).toFixed(3) : "?";
  return [["Flags", `0x${fl.toString(16).toUpperCase()}`], ["Unit GUID", g ? g.formatted : "Unknown"], ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_TELEPORT [3608 / 0x0E18] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});