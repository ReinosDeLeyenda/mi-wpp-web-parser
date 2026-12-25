window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2662", {
  opcode: "OP_2662",
  guessedName: "SMSG_MOVE_SET_COLLISION_HEIGHT",
  parse(bytes) {
    if (bytes.length < 12) return null;
    const { readF32, readU32 } = window.WPP_AI_GUESS.helpers;
    const val = readF32(bytes, 4).toFixed(4);
    const counter = readU32(bytes, 8);
    return {
      title: "SMSG_MOVE_SET_COLLISION_HEIGHT [2662 / 0x0A66] (V5 / Build 16057)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Height / Scale", `${val}`],
        ["Counter / Ack", `${counter}`]
      ]
    };
  }
});