window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3752", {
  opcode: "OP_3752",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 6) return null;
  return [["Uncompressed Size", `${readU32(bytes, 0)} bytes`], ["Compressed Size", `${bytes.length - 4} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_COMPRESSED_DATA [3752 / 0x0EA8] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});