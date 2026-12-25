window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3881", {
  opcode: "OP_3881",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 4) return null;
  return [["Realm ID", `${readU32(bytes, 0)}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_REALM_ID_NOTIFY [3881 / 0x0F29] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});