window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9648", {
  opcode: "OP_9648",
  guessedName: "SMSG_WARDEN_DATA_INIT",
  parse(bytes) {
    if (bytes.length !== 5) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_WARDEN_DATA_INIT [9648 / 0x25B0] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});