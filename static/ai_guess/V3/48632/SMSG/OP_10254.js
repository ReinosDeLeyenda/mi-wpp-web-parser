window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10254", {
  opcode: "OP_10254",
  guessedName: "SMSG_BNET_PRESENCE_UPDATE",
  parse(bytes) {
    const ascii = Array.from(bytes).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : " ").join("").replace(/\s+/g, " ").trim();
    return {
      title: "SMSG_BNET_PRESENCE_UPDATE [10254] (V3 / Build 48632 Protobuf)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Payload Size", `${bytes.length} bytes (Battle.net Presence / RealID)`],
        ["Extracted Strings", ascii.slice(0, 140) || "(Binary presence data)"]
      ]
    };
  }
});
