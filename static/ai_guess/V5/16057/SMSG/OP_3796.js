window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3796", {
  opcode: "OP_3796",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readF32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  const hdr = readU32(bytes, 0);
  const spd = readF32(bytes, 8).toFixed(3);
  const x = readF32(bytes, 12).toFixed(3);
  return [["Header", `0x${hdr.toString(16).toUpperCase()}`], ["Speed", `${spd}`], ["Coord X", `${x}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_MOVE_UPDATE_RUN_SPEED [3796 / 0x0ED4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});