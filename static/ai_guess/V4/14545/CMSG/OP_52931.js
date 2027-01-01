window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_52931", {
  opcode: "OP_52931",
  guessedName: "CMSG_AUCTION_REMOVE_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Auctioneer GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Auction Id", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_AUCTION_REMOVE_ITEM [52931 / 0xCEC3] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
