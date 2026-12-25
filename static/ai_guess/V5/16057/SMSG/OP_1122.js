window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_1122", {
  opcode: "OP_1122",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Data Type", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_UPDATE_ACCOUNT_DATA_COMPLETE [1122 / 0x0462] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});