window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_3447", {
  opcode: "OP_3447",
  guessedName: "CMSG_ITEM_PURCHASE_REFUND",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Item GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_ITEM_PURCHASE_REFUND [3447 / 0x0D77] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
