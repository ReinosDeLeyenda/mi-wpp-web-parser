window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_31500", {
  opcode: "OP_31500",
  guessedName: "CMSG_SET_TRADE_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Trade Slot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Bag", ${dv.getInt8(off)}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Bag Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SET_TRADE_ITEM [31500 / 0x7B0C] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
