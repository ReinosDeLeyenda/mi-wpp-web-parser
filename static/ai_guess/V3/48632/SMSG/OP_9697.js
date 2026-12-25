window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_9697", {
  opcode: "OP_9697",
  guessedName: "SMSG_ENCOUNTER_STATE",
  parse(bytes) {
    if (bytes.length < 40) return null;
    const txt = new TextDecoder("latin1").decode(bytes.slice(0, 64));
    const idMatch = txt.match(/\d{4,6}/);
    return {
      title: "SMSG_ENCOUNTER_STATE [9697 / 0x25E1] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Encounter / Raid State Size", `${bytes.length} bytes`],
        ["Embedded Encounter ID", idMatch ? idMatch[0] : "Binary raid state"]
      ]
    };
  }
});