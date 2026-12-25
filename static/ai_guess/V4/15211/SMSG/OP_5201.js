window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5201", {
  opcode: "OP_5201",
  parse(bytes) {
    if (bytes.length < 577) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const spec = bytes[0];
    let active = 0;
    const preview = [];
    for (let i = 0; i < 144; i++) {
      const val = readU32(bytes, 1 + i * 4);
      if (val !== 0) {
        active++;
        if (preview.length < 8) {
          const action = val & 0x00FFFFFF;
          const type = (val >>> 24) & 0xFF;
          preview.push(`Slot ${i}: ${action} (Type 0x${type.toString(16).toUpperCase()})`);
        }
      }
    }
    return {
      title: "SMSG_ACTION_BUTTONS [5201 / 0x1451] (V4 / Build 15211)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Talent Spec", `${spec}`],
        ["Active Buttons", `${active} / 144`],
        ["Sample Slots", preview.join(" | ") || "Empty"]
      ]
    };
  }
});