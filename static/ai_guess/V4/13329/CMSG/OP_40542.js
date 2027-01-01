window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_40542", {
  opcode: "OP_40542",
  guessedName: "CMSG_GROUP_INVITE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    let sEnd_8 = off; while (sEnd_8 < bytes.length && bytes[sEnd_8] !== 0) sEnd_8++;
    if (sEnd_9 >= bytes.length) return null;
    fields.push(["Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_10))]); off = sEnd_10 + 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Proposed Roles", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GROUP_INVITE [40542 / 0x9E5E] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
