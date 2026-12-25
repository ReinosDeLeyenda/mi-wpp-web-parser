window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2689", {
  opcode: "OP_2689",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  return [["Count", `${bytes[0]}`], ["Payload Size", `${bytes.length} bytes`]];
})();
    if (!fields) return null;
    return { title: "SMSG_GUILD_EVENT_LOG_QUERY_RESULTS [2689 / 0x0A81] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});