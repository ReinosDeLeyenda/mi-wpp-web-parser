window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10132", {
  opcode: "OP_10132",
  guessedName: "SMSG_SERVER_INFO_2794",
  parse(bytes) {
    if (bytes.length !== 4) return null;
    const hex = bytes.length ? Array.from(bytes).map(b => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") : "(Empty payload)";
    return {
      title: "SMSG_SERVER_INFO_2794 [10132 / 0x2794] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [["Payload", hex]]
    };
  }
});