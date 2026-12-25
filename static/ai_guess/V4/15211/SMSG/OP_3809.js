window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_3809", {
  opcode: "OP_3809",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 17) return null;
  return [["Header", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`], ["Coord X / Y", `${readF32(bytes, 5).toFixed(3)} / ${readF32(bytes, 9).toFixed(3)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_ON_MONSTER_MOVE [3809 / 0x0EE1] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});