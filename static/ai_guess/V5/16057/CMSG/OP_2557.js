window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2557", {
  opcode: "OP_2557",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readPackedGuid } = window.WPP_AI_GUESS.helpers;
  const g = readPackedGuid(bytes, 7);
  return [["Bag / Slot", `${bytes[0]} / ${bytes[1]}`], ["Item GUID", g ? g.formatted : "Unknown"]];
})();
    if (!fields) return null;
    return { title: "CMSG_USE_ITEM [2557 / 0x09FD] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});