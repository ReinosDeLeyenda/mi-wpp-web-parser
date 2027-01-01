window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_28696", {
  opcode: "OP_28696",
  guessedName: "CMSG_CLEAR_TRADE_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_CLEAR_TRADE_ITEM [28696 / 0x7018] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
