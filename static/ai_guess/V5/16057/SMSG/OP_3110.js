window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3110", {
  opcode: "OP_3110",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 8) return null;
  const realmId = readU32(bytes, 0);
  const names = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(6)).match(/[\x20-\x7E]{3,}/g) || [];
  return [["Realm ID", `${realmId}`], ["Realm Names", names.slice(0, 2).join(" / ") || "None"]];
})();
    if (!fields) return null;
    return { title: "SMSG_QUERY_REALM_NAME_RESPONSE [3110 / 0x0C26] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});