window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2083", {
  opcode: "OP_2083",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Item Class", `${bytes[0]}`], ["Proficiency Mask", bytes.length >= 5 ? `0x${readU32(bytes, 1).toString(16).toUpperCase()}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_SET_PROFICIENCY [2083 / 0x0823] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});