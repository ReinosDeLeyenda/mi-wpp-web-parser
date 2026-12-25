window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10521", {
  opcode: "OP_10521",
  guessedName: "SMSG_QUERY_PLAYER_NAME_RESPONSE",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const names = new TextDecoder("latin1").decode(bytes.slice(12)).match(/[A-Za-z]{3,16}/g) || [];
    return {
      title: "SMSG_QUERY_PLAYER_NAME_RESPONSE [10521 / 0x2919] (V3 Classic / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Character Name", names.length ? names[names.length - 1] : "Unknown"],
        ["Payload Size", `${bytes.length} bytes`]
      ]
    };
  }
});