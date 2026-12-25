window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3521", {
  opcode: "OP_3521",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32, readFullGuid } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 16) return null;
  const g = readFullGuid(bytes, 0);
  const menuId = readU32(bytes, 8);
  const textId = readU32(bytes, 12);
  return [["NPC GUID", g ? g.formatted : "Unknown"], ["Menu ID / Text ID", `${menuId} / ${textId}`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GOSSIP_MESSAGE_ALT [3521 / 0x0DC1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});