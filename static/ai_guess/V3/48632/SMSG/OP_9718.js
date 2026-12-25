window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9718", {
  opcode: "OP_9718",
  guessedName: "SMSG_WHO",
  parse(bytes) {
    if (bytes.length < 20) return null;
    const names = new TextDecoder("latin1").decode(bytes).match(/[A-Za-z0-9_.-]{5,36}/g) || [];
    const bnetEntries = names.filter(s => s.includes("bnet_id"));
    return {
      title: "SMSG_WHO [9718 / 0x25F6] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Matched Players", `${bnetEntries.length || names.length}`],
        ["Sample Entries", (bnetEntries.length ? bnetEntries : names).slice(0, 5).join(", ")]
      ]
    };
  }
});