# Bạch Đằng landing to Mê Linh Square

Reviewed the road and waterfront paving in district-1-main. The judgments apply to the river-facing views and pedestrian approaches.

| Location, north to south | Views | Visual result |
| --- | --- | --- |
| Mê Linh waterfront crossings | melinhfront, melinhcrossing | 7/10. Tactile pads meet the graded paving. The station barriers flank a clear opening. |
| Station-side path and Bạch Đằng Park | melinhfront, parkfront, parkpaving | 7/10. The paving carries the route past the station, over the park verge, and toward Pier 2. |
| Pier 3 and the harbour road | pierfront, harbourfront | 7/10. The graded path meets the ferry plaza. A shallow gutter gives the road a legible edge. |
| Hàm Nghi landing and crossing | harbourfront | 7/10. The deck, approach and zebra read together in the same view. |

## References

- [Google Maps satellite view of Mê Linh Square and the station](https://www.google.com/maps/@10.7749,106.7069,18.65z/data=!3m1!1e3)
- [Nhân Dân photos of the renovated wharf and square](https://en.nhandan.vn/ho-chi-minh-city-inaugurates-bach-dang-wharf-and-me-linh-park-renovation-project-post112011.html)
- [Dân Việt aerial photos of the road and park](https://danviet.vn/khanh-thanh-cong-vien-me-linh-ben-bach-dang-tao-khong-gian-van-hoa-sai-gon-300-nam-tren-ben-du-thuyen-20220317104036124-d1007547.html)

Satellite imagery established the present shoreline and road alignment. Photos established the pale paving and how paths meet the crossings. The model follows the project's existing geometry for exact widths and grades.

## Checks

- Reviewed the six views above in day, sunset and night. Production build passed.
- Zero console errors in the 18-view sweep and six-shot park recheck. The full sweep ranged from 8 to 33 FPS. The park rerun reached 23 to 30 FPS in the same headless harness.
- 195 sampled points along Tôn Đức Thắng had road surface and clear static geometry at the sampled road centres. Six horizontal rays through the two Mê Linh landings found zero obstructions. Park ramp heights at four spots were 0.260, 0.299, 0.340, and 0.340 m.
- Limits include approximate grades and sampled static clearance. Physical-device performance and a full walking traversal are unverified.
