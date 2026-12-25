window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2788", {
  opcode: "OP_2788",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  return [["Flags / Count", `${readU32(bytes, 4)}`], ["Block Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_ALL_ACHIEVEMENT_DATA [2788 / 0x0AE4] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});