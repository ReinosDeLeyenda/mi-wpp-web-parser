window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1893", {
  opcode: "OP_1893",
  guessedName: "CMSG_AUCTION_LIST_PENDING_SALES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_AUCTION_LIST_PENDING_SALES [1893 / 0x0765] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
