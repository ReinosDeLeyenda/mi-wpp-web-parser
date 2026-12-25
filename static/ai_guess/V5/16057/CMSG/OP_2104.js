window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2104", {
  opcode: "OP_2104",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readFullGuid } = window.WPP_AI_GUESS.helpers;
  const g = readFullGuid(bytes, 0);
  return [["Looted Unit GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_LOOT_UNIT [2104 / 0x0838] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});