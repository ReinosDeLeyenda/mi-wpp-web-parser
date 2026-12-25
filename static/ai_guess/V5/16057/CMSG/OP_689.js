window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_689", {
  opcode: "OP_689",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 0);
  return [["Target / Caster GUID", g ? g.formatted : "None"]];
})();
    if (!fields) return null;
    return { title: "CMSG_CANCEL_CAST [689 / 0x02B1] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});