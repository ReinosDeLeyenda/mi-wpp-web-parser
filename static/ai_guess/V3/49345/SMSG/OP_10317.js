window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_10317", {
  opcode: "OP_10317",
  parse(bytes) {
    if (bytes.length < 5) return null;
    const { readU32 } = window.WPP_AI_GUESS.helpers;
    const count = readU32(bytes, 1);
    const firstId = bytes.length >= 9 ? readU32(bytes, 5) : 0;
    return {
      title: "SMSG_BNET_FRIEND_IDS [10317 / 0x284D] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Account IDs Count", `${count}`],
        ["First Account ID", `${firstId} (0x${firstId.toString(16).toUpperCase()})`]
      ]
    };
  }
});