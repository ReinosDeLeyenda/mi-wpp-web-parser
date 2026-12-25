window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2734", {
  opcode: "OP_2734",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 23) return null;
  const x = readF32(bytes, 11).toFixed(3);
  const y = readF32(bytes, 15).toFixed(3);
  const z = readF32(bytes, 19).toFixed(3);
  return [["Movement Flags", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Position (X, Y, Z)", `${x}, ${y}, ${z}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE [2734 / 0x0AAE] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});