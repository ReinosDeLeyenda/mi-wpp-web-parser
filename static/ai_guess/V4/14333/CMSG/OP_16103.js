window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_16103", {
  opcode: "OP_16103",
  guessedName: "CMSG_AUCTION_LIST_PENDING_SALES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_AUCTION_LIST_PENDING_SALES [16103 / 0x3EE7] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
