window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_11201", {
  opcode: "OP_11201",
  guessedName: "SMSG_CHANNEL_NOTIFY",
  parse(bytes) {
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const ascii = Array.from(bytes.slice(20)).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : "").join("");
    return {
      title: "SMSG_CHANNEL_NOTIFY [11201] (V3 / Build 48632)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Flags / Type", `0x${readU32(bytes, 0).toString(16).toUpperCase()}`],
        ["Channel Name", ascii || "(Unknown)"]
      ]
    };
  }
});
