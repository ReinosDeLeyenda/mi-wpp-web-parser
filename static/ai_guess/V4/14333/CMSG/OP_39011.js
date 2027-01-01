window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_39011", {
  opcode: "OP_39011",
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
      title: "CMSG_SET_TRADE_ITEM [39011 / 0x9863] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
