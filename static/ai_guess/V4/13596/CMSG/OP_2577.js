window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_2577", {
  opcode: "OP_2577",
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
      title: "CMSG_SET_TRADE_ITEM [2577 / 0x0A11] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
