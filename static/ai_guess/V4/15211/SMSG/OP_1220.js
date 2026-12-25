window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1220", {
  opcode: "OP_1220",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  return [["Realm ID", bytes.length >= 4 ? `${readU32(bytes, 0)}` : "0"]];
})();
    if (!fields) return null;
    return { title: "SMSG_REALM_ID_NOTIFY [1220 / 0x04C4] (V4 / Build 15211)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});