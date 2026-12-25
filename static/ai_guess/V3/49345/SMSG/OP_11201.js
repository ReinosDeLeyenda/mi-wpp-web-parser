window.WPP_AI_GUESS.register("V3", "49345", "SMSG", "OP_11201", {
  opcode: "OP_11201",
  parse(bytes) {
    const { readU16, readU32, readI32, readF32, readPackedGuid128 } = window.WPP_AI_GUESS.helpers;
    if (bytes.length < 28) return null;
    const notifyType = bytes[0];
    const sender = readPackedGuid128(bytes, 19);
    let chName = "";
    if (sender && sender.offset < bytes.length) {
      chName = new TextDecoder("utf-8").decode(bytes.slice(sender.offset)).replace(/\0+$/, "");
    }
    return {
      title: "SMSG_CHANNEL_NOTIFY [11201 / 0x2BC1] (V3 / Build 49345)",
      consumed: `${bytes.length} / ${bytes.length} bytes`,
      fields: [
        ["Notify Type", `${notifyType}`],
        ["Sender GUID", sender ? sender.formatted : "None"],
        ["Channel Name", chName || "Unknown"]
      ]
    };
  }
});
